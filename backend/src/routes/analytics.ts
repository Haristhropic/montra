import { Router } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../middleware/auth';

export const analyticsRouter = Router();
analyticsRouter.use(requireAuth);

analyticsRouter.get('/summary', async (req: AuthRequest, res) => {
  const periodParam = typeof req.query.period === 'string' ? req.query.period : 'monthly';
  const period = ['weekly', 'monthly', 'yearly'].includes(periodParam)
    ? (periodParam as 'weekly' | 'monthly' | 'yearly')
    : 'monthly';

  const now = new Date();
  const start = new Date(now);
  if (period === 'weekly') start.setUTCDate(now.getUTCDate() - 7);
  else if (period === 'monthly') start.setUTCDate(1);
  else start.setUTCMonth(0, 1);
  start.setUTCHours(0, 0, 0, 0);

  const txs = await prisma.transaction.findMany({
    where: {
      userId: req.user!.userId,
      deletedAt: null,
      type: { in: ['INCOME', 'EXPENSE'] }, // Transfers excluded (PRD 5.6)
      occurredAt: { gte: start },
    },
    select: { type: true, amount: true, category: true },
  });

  let totalIncome = 0;
  let totalExpenses = 0;
  const categoryTotals: Record<string, number> = {};

  for (const tx of txs) {
    if (tx.type === 'INCOME') totalIncome += tx.amount;
    else {
      totalExpenses += tx.amount;
      categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
    }
  }

  const netCashFlow = totalIncome - totalExpenses;
  const savingsRate =
    totalIncome > 0 ? Math.round((netCashFlow / totalIncome) * 100) : null;

  const expenseBreakdown = Object.entries(categoryTotals)
    .map(([category, amount]) => ({
      category,
      amount,
      percentage: totalExpenses > 0 ? Math.round((amount / totalExpenses) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const days = period === 'weekly' ? 7 : period === 'monthly' ? 30 : 365;

  res.json({
    period,
    currency: 'IDR',
    totalIncome,
    totalExpenses,
    netCashFlow,
    savingsRate,
    averageDailySpending: Math.round(totalExpenses / days),
    largestExpenseCategory: expenseBreakdown[0]?.category ?? null,
    expenseBreakdown,
  });
});

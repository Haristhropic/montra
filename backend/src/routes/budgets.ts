import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../middleware/auth';

export const budgetsRouter = Router();
budgetsRouter.use(requireAuth);

export const createBudgetSchema = z.object({
  category: z.string().min(1),
  limit: z.number().int().min(1),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export async function listBudgetsWithProgress(userId: string) {
  const [budgets, expenses] = await Promise.all([
    prisma.budget.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.transaction.findMany({
      where: { userId, type: 'EXPENSE', deletedAt: null },
      select: { amount: true, category: true, occurredAt: true },
    }),
  ]);

  return budgets.map((b) => {
    const spent = expenses
      .filter((e) => {
        const inPeriod = e.occurredAt >= b.startDate && e.occurredAt <= b.endDate;
        if (!inPeriod) return false;
        return b.category === 'Overall' || e.category === b.category;
      })
      .reduce((sum, e) => sum + e.amount, 0);

    const percentage = Math.round((spent / b.limit) * 100);
    const alertLevel = percentage >= 100 ? 'EXCEEDED' : percentage >= 80 ? 'WARNING' : 'OK';

    return { ...b, spent, percentage, alertLevel };
  });
}

export async function upsertBudget(
  userId: string,
  input: z.infer<typeof createBudgetSchema>,
) {
  const now = new Date();
  const startDate = input.startDate
    ? new Date(input.startDate)
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const endDate = input.endDate
    ? new Date(input.endDate)
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59));

  const existing = await prisma.budget.findFirst({
    where: { userId, category: input.category, deletedAt: null },
  });

  if (existing) {
    return prisma.budget.update({
      where: { id: existing.id },
      data: { limit: input.limit, startDate, endDate },
    });
  }

  return prisma.budget.create({
    data: {
      userId,
      category: input.category,
      limit: input.limit,
      startDate,
      endDate,
    },
  });
}

budgetsRouter.get('/', async (req: AuthRequest, res) => {
  const data = await listBudgetsWithProgress(req.user!.userId);
  res.json(data);
});

budgetsRouter.post('/', async (req: AuthRequest, res) => {
  const parsed = createBudgetSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues.map((i) => i.message).join(', ') });
    return;
  }
  const budget = await upsertBudget(req.user!.userId, parsed.data);
  res.status(201).json(budget);
});

budgetsRouter.delete('/:id', async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const existing = await prisma.budget.findFirst({
    where: { id, userId: req.user!.userId, deletedAt: null },
  });
  if (!existing) {
    res.status(404).json({ message: 'Budget not found' });
    return;
  }
  const deleted = await prisma.budget.update({
    where: { id },
    data: { deletedAt: new Date() },
  });
  res.json(deleted);
});

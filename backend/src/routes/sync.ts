import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../middleware/auth';
import { listBudgetsWithProgress, upsertBudget } from './budgets';
import { addGoalContribution, createGoal, listGoals } from './goals';
import {
  createTransaction,
  listTransactions,
  softDeleteTransaction,
} from './transactions';
import { createWallet, listWalletsWithBalances } from './wallets';

export const syncRouter = Router();
syncRouter.use(requireAuth);

const syncPushSchema = z.object({
  operations: z.array(
    z.object({
      operationId: z.string().min(1),
      entityType: z.enum(['wallet', 'transaction', 'budget', 'goal']),
      action: z.enum(['create', 'delete', 'contribute']),
      payload: z.record(z.any()),
    }),
  ),
});

async function buildSnapshot(userId: string) {
  const [wallets, transactions, budgets, goals] = await Promise.all([
    listWalletsWithBalances(userId),
    listTransactions(userId),
    listBudgetsWithProgress(userId),
    listGoals(userId),
  ]);

  return {
    syncedAt: new Date().toISOString(),
    wallets,
    transactions,
    budgets,
    goals,
  };
}

syncRouter.get('/pull', async (req: AuthRequest, res) => {
  const snapshot = await buildSnapshot(req.user!.userId);
  res.json(snapshot);
});

syncRouter.post('/push', async (req: AuthRequest, res) => {
  const parsed = syncPushSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues.map((i) => i.message).join(', ') });
    return;
  }

  const userId = req.user!.userId;
  const acknowledged: string[] = [];
  const failed: { operationId: string; reason: string }[] = [];

  for (const op of parsed.data.operations) {
    try {
      const alreadyApplied = await prisma.syncOperation.findUnique({
        where: { operationId: op.operationId },
      });
      if (alreadyApplied) {
        acknowledged.push(op.operationId);
        continue;
      }

      let entityId = op.payload?.id || op.operationId;

      if (op.entityType === 'wallet' && op.action === 'create') {
        const created = await createWallet(userId, op.payload as any);
        entityId = created.id;
      } else if (op.entityType === 'transaction' && op.action === 'create') {
        const created = await createTransaction(userId, {
          ...(op.payload as any),
          clientOperationId: op.operationId,
        });
        entityId = created.id;
      } else if (op.entityType === 'transaction' && op.action === 'delete') {
        await softDeleteTransaction(userId, op.payload.id);
      } else if (op.entityType === 'budget' && op.action === 'create') {
        const created = await upsertBudget(userId, op.payload as any);
        entityId = created.id;
      } else if (op.entityType === 'goal' && op.action === 'create') {
        const created = await createGoal(userId, op.payload as any);
        entityId = created.id;
      } else if (op.entityType === 'goal' && op.action === 'contribute') {
        await addGoalContribution(userId, op.payload.goalId, op.payload as any);
        entityId = op.payload.goalId;
      }

      await prisma.syncOperation.create({
        data: {
          userId,
          operationId: op.operationId,
          entityType: op.entityType,
          entityId,
          action: op.action,
        },
      });

      acknowledged.push(op.operationId);
    } catch (err: any) {
      failed.push({
        operationId: op.operationId,
        reason: err?.message || 'Sync operation failed',
      });
    }
  }

  const snapshot = await buildSnapshot(userId);
  res.json({ acknowledged, failed, snapshot });
});

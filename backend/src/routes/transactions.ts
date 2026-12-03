import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../middleware/auth';

export const transactionsRouter = Router();
transactionsRouter.use(requireAuth);

export const createTransactionSchema = z.object({
  type: z.enum(['INCOME', 'EXPENSE', 'TRANSFER']),
  amount: z.number().int().min(1),
  walletId: z.string().min(1),
  destWalletId: z.string().optional(),
  category: z.string().optional(),
  occurredAt: z.string().min(1),
  description: z.string().optional(),
  notes: z.string().optional(),
  clientOperationId: z.string().optional(),
});

const updateTransactionSchema = z.object({
  amount: z.number().int().min(1).optional(),
  category: z.string().optional(),
  occurredAt: z.string().optional(),
  description: z.string().optional(),
  notes: z.string().optional(),
});

export async function listTransactions(
  userId: string,
  filters: { type?: string; walletId?: string; category?: string; search?: string } = {},
) {
  return prisma.transaction.findMany({
    where: {
      userId,
      deletedAt: null,
      ...(filters.type ? { type: filters.type } : {}),
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.walletId
        ? { OR: [{ walletId: filters.walletId }, { destWalletId: filters.walletId }] }
        : {}),
      ...(filters.search
        ? {
            OR: [
              { description: { contains: filters.search } },
              { category: { contains: filters.search } },
              { notes: { contains: filters.search } },
            ],
          }
        : {}),
    },
    orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
  });
}

export async function createTransaction(
  userId: string,
  input: z.infer<typeof createTransactionSchema>,
) {
  // PRD 5.4 Rule 8: Idempotency so retries never create duplicate records
  if (input.clientOperationId) {
    const existing = await prisma.transaction.findUnique({
      where: { clientOperationId: input.clientOperationId },
    });
    if (existing) {
      if (existing.userId !== userId) {
        throw Object.assign(new Error('Operation ID belongs to another user'), { status: 403 });
      }
      return existing;
    }
  }

  const sourceWallet = await prisma.wallet.findFirst({
    where: { id: input.walletId, userId, isArchived: false, deletedAt: null },
  });
  if (!sourceWallet) {
    throw Object.assign(new Error('Selected wallet is invalid or not owned by user'), {
      status: 403,
    });
  }

  if (input.type === 'TRANSFER') {
    if (!input.destWalletId) {
      throw Object.assign(new Error('Destination wallet is required for transfers'), {
        status: 400,
      });
    }
    if (input.destWalletId === input.walletId) {
      throw Object.assign(new Error('Source and destination wallets must be different'), {
        status: 400,
      });
    }
    const destWallet = await prisma.wallet.findFirst({
      where: { id: input.destWalletId, userId, isArchived: false, deletedAt: null },
    });
    if (!destWallet) {
      throw Object.assign(new Error('Destination wallet is invalid or not owned by user'), {
        status: 403,
      });
    }
    if (destWallet.currency !== sourceWallet.currency) {
      throw Object.assign(new Error('Cross-currency transfers are not supported'), {
        status: 400,
      });
    }
  }

  return prisma.transaction.create({
    data: {
      userId,
      type: input.type,
      amount: input.amount,
      walletId: input.walletId,
      destWalletId: input.type === 'TRANSFER' ? input.destWalletId : null,
      category: input.type === 'TRANSFER' ? 'Transfer' : input.category || 'Other',
      occurredAt: new Date(input.occurredAt),
      description: input.description?.trim() || null,
      notes: input.notes?.trim() || null,
      clientOperationId: input.clientOperationId || null,
    },
  });
}

export async function softDeleteTransaction(userId: string, id: string) {
  const tx = await prisma.transaction.findFirst({
    where: { id, userId, deletedAt: null },
  });
  if (!tx) {
    throw Object.assign(new Error('Transaction not found'), { status: 404 });
  }
  return prisma.transaction.update({
    where: { id },
    data: { deletedAt: new Date(), revision: { increment: 1 } },
  });
}

transactionsRouter.get('/', async (req: AuthRequest, res) => {
  const data = await listTransactions(req.user!.userId, {
    type: typeof req.query.type === 'string' ? req.query.type : undefined,
    walletId: typeof req.query.walletId === 'string' ? req.query.walletId : undefined,
    category: typeof req.query.category === 'string' ? req.query.category : undefined,
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
  });
  res.json(data);
});

transactionsRouter.post('/', async (req: AuthRequest, res) => {
  const parsed = createTransactionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues.map((i) => i.message).join(', ') });
    return;
  }
  try {
    const created = await createTransaction(req.user!.userId, parsed.data);
    res.status(201).json(created);
  } catch (err: any) {
    res.status(err?.status || 500).json({ message: err?.message || 'Failed to create transaction' });
  }
});

transactionsRouter.patch('/:id', async (req: AuthRequest, res) => {
  const parsed = updateTransactionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues.map((i) => i.message).join(', ') });
    return;
  }
  const id = String(req.params.id);
  const tx = await prisma.transaction.findFirst({
    where: { id, userId: req.user!.userId, deletedAt: null },
  });
  if (!tx) {
    res.status(404).json({ message: 'Transaction not found' });
    return;
  }
  const updated = await prisma.transaction.update({
    where: { id },
    data: {
      ...(parsed.data.amount !== undefined ? { amount: parsed.data.amount } : {}),
      ...(parsed.data.category !== undefined ? { category: parsed.data.category } : {}),
      ...(parsed.data.occurredAt !== undefined
        ? { occurredAt: new Date(parsed.data.occurredAt) }
        : {}),
      ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
      revision: { increment: 1 },
    },
  });
  res.json(updated);
});

transactionsRouter.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const deleted = await softDeleteTransaction(req.user!.userId, String(req.params.id));
    res.json(deleted);
  } catch (err: any) {
    res.status(err?.status || 500).json({ message: err?.message || 'Delete failed' });
  }
});

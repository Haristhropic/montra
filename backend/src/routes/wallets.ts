import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../middleware/auth';

export const walletsRouter = Router();
walletsRouter.use(requireAuth);

export const createWalletSchema = z.object({
  name: z.string().min(1),
  type: z.enum(['CASH', 'BANK', 'EWALLET']),
  currency: z.string().optional(),
  openingBalance: z.number().int().min(0).optional(),
  icon: z.string().optional(),
  color: z.string().optional(),
});

const updateWalletSchema = z.object({
  name: z.string().min(1).optional(),
  isArchived: z.boolean().optional(),
  icon: z.string().optional(),
  color: z.string().optional(),
});

// PRD 7.2: Wallet Balance = Opening Balance + Income - Expenses + Transfer Credits - Transfer Debits
export async function listWalletsWithBalances(userId: string) {
  const [wallets, transactions] = await Promise.all([
    prisma.wallet.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.transaction.findMany({
      where: { userId, deletedAt: null },
      select: { type: true, amount: true, walletId: true, destWalletId: true },
    }),
  ]);

  const balanceMap = new Map<string, number>();
  for (const w of wallets) {
    balanceMap.set(w.id, w.openingBalance);
  }

  for (const tx of transactions) {
    if (tx.type === 'INCOME') {
      balanceMap.set(tx.walletId, (balanceMap.get(tx.walletId) ?? 0) + tx.amount);
    } else if (tx.type === 'EXPENSE') {
      balanceMap.set(tx.walletId, (balanceMap.get(tx.walletId) ?? 0) - tx.amount);
    } else if (tx.type === 'TRANSFER') {
      balanceMap.set(tx.walletId, (balanceMap.get(tx.walletId) ?? 0) - tx.amount);
      if (tx.destWalletId) {
        balanceMap.set(
          tx.destWalletId,
          (balanceMap.get(tx.destWalletId) ?? 0) + tx.amount,
        );
      }
    }
  }

  return wallets.map((w) => ({
    ...w,
    balance: balanceMap.get(w.id) ?? w.openingBalance,
  }));
}

export async function createWallet(
  userId: string,
  input: z.infer<typeof createWalletSchema>,
) {
  const wallet = await prisma.wallet.create({
    data: {
      userId,
      name: input.name.trim(),
      type: input.type,
      currency: input.currency || 'IDR',
      openingBalance: input.openingBalance ?? 0,
      icon: input.icon || 'wallet',
      color: input.color || '#173B2F',
    },
  });
  return { ...wallet, balance: wallet.openingBalance };
}

walletsRouter.get('/', async (req: AuthRequest, res) => {
  const data = await listWalletsWithBalances(req.user!.userId);
  res.json(data);
});

walletsRouter.post('/', async (req: AuthRequest, res) => {
  const parsed = createWalletSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues.map((i) => i.message).join(', ') });
    return;
  }
  const wallet = await createWallet(req.user!.userId, parsed.data);
  res.status(201).json(wallet);
});

walletsRouter.patch('/:id', async (req: AuthRequest, res) => {
  const parsed = updateWalletSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues.map((i) => i.message).join(', ') });
    return;
  }
  const walletId = String(req.params.id);
  const existing = await prisma.wallet.findFirst({
    where: { id: walletId, userId: req.user!.userId, deletedAt: null },
  });
  if (!existing) {
    res.status(404).json({ message: 'Wallet not found' });
    return;
  }
  const updated = await prisma.wallet.update({
    where: { id: walletId },
    data: parsed.data,
  });
  res.json(updated);
});

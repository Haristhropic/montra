import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth } from '../middleware/auth';

export const goalsRouter = Router();
goalsRouter.use(requireAuth);

export const createGoalSchema = z.object({
  name: z.string().min(1),
  targetAmount: z.number().int().min(1),
  targetDate: z.string().optional(),
});

export const goalContributionSchema = z.object({
  type: z.enum(['CONTRIBUTION', 'WITHDRAWAL']),
  amount: z.number().int().min(1),
  note: z.string().optional(),
});

export async function listGoals(userId: string) {
  const goals = await prisma.savingGoal.findMany({
    where: { userId, deletedAt: null },
    include: { contributions: true },
    orderBy: { createdAt: 'asc' },
  });

  return goals.map((g) => {
    const allocated = g.contributions.reduce((sum, c) => {
      return c.type === 'CONTRIBUTION' ? sum + c.amount : sum - c.amount;
    }, 0);
    return {
      id: g.id,
      name: g.name,
      targetAmount: g.targetAmount,
      allocatedAmount: Math.max(0, allocated),
      currency: g.currency,
      targetDate: g.targetDate,
      status: g.status,
    };
  });
}

export async function createGoal(
  userId: string,
  input: z.infer<typeof createGoalSchema>,
) {
  const goal = await prisma.savingGoal.create({
    data: {
      userId,
      name: input.name.trim(),
      targetAmount: input.targetAmount,
      targetDate: input.targetDate ? new Date(input.targetDate) : null,
    },
  });
  return { ...goal, allocatedAmount: 0 };
}

export async function addGoalContribution(
  userId: string,
  goalId: string,
  input: z.infer<typeof goalContributionSchema>,
) {
  const goal = await prisma.savingGoal.findFirst({
    where: { id: goalId, userId, deletedAt: null },
    include: { contributions: true },
  });
  if (!goal) {
    throw Object.assign(new Error('Saving goal not found'), { status: 404 });
  }

  const currentAllocated = goal.contributions.reduce((sum, c) => {
    return c.type === 'CONTRIBUTION' ? sum + c.amount : sum - c.amount;
  }, 0);

  if (input.type === 'WITHDRAWAL' && input.amount > currentAllocated) {
    throw Object.assign(new Error('Withdrawal exceeds current allocated amount'), {
      status: 400,
    });
  }

  const nextAllocated =
    input.type === 'CONTRIBUTION'
      ? currentAllocated + input.amount
      : currentAllocated - input.amount;

  const nextStatus = nextAllocated >= goal.targetAmount ? 'COMPLETED' : 'ACTIVE';

  await prisma.$transaction([
    prisma.goalContribution.create({
      data: {
        goalId,
        type: input.type,
        amount: input.amount,
        note: input.note?.trim() || null,
      },
    }),
    prisma.savingGoal.update({
      where: { id: goalId },
      data: { status: nextStatus },
    }),
  ]);

  return {
    id: goal.id,
    name: goal.name,
    targetAmount: goal.targetAmount,
    allocatedAmount: nextAllocated,
    status: nextStatus,
  };
}

goalsRouter.get('/', async (req: AuthRequest, res) => {
  const data = await listGoals(req.user!.userId);
  res.json(data);
});

goalsRouter.post('/', async (req: AuthRequest, res) => {
  const parsed = createGoalSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues.map((i) => i.message).join(', ') });
    return;
  }
  const created = await createGoal(req.user!.userId, parsed.data);
  res.status(201).json(created);
});

goalsRouter.post('/:id/contributions', async (req: AuthRequest, res) => {
  const parsed = goalContributionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues.map((i) => i.message).join(', ') });
    return;
  }
  try {
    const result = await addGoalContribution(
      req.user!.userId,
      String(req.params.id),
      parsed.data,
    );
    res.json(result);
  } catch (err: any) {
    res.status(err?.status || 500).json({ message: err?.message || 'Contribution failed' });
  }
});

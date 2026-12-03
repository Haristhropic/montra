import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { AuthRequest, requireAuth, signAccessToken } from '../middleware/auth';

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const googleSchema = z.object({
  email: z.string().email(),
  googleId: z.string().min(1),
  name: z.string().optional(),
});

function formatAuthResponse(user: {
  id: string;
  email: string;
  name: string;
  preferredCurrency: string;
}) {
  return {
    accessToken: signAccessToken(user),
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      preferredCurrency: user.preferredCurrency,
    },
  };
}

authRouter.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues.map((i) => i.message).join(', ') });
    return;
  }

  const email = parsed.data.email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    res.status(409).json({ message: 'An account with this email already exists' });
    return;
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      name: parsed.data.name.trim(),
    },
  });

  res.status(201).json(formatAuthResponse(user));
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues.map((i) => i.message).join(', ') });
    return;
  }

  const email = parsed.data.email.toLowerCase().trim();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) {
    res.status(401).json({ message: 'Invalid email or password' });
    return;
  }

  const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ message: 'Invalid email or password' });
    return;
  }

  res.json(formatAuthResponse(user));
});

authRouter.post('/google', async (req, res) => {
  const parsed = googleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: parsed.error.issues.map((i) => i.message).join(', ') });
    return;
  }

  const email = parsed.data.email.toLowerCase().trim();
  let user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    user = await prisma.user.create({
      data: {
        email,
        googleId: parsed.data.googleId,
        name: parsed.data.name?.trim() || email.split('@')[0],
      },
    });
  } else if (!user.googleId) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { googleId: parsed.data.googleId },
    });
  }

  res.json(formatAuthResponse(user));
});

authRouter.get('/me', requireAuth, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.userId },
    select: {
      id: true,
      email: true,
      name: true,
      preferredCurrency: true,
      timezone: true,
      createdAt: true,
    },
  });
  if (!user) {
    res.status(401).json({ message: 'User not found' });
    return;
  }
  res.json(user);
});

authRouter.delete('/account', requireAuth, async (req: AuthRequest, res) => {
  await prisma.user.delete({ where: { id: req.user!.userId } });
  res.json({ deleted: true });
});

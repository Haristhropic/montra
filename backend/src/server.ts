import 'dotenv/config';
import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import { analyticsRouter } from './routes/analytics';
import { authRouter } from './routes/auth';
import { budgetsRouter } from './routes/budgets';
import { goalsRouter } from './routes/goals';
import { syncRouter } from './routes/sync';
import { transactionsRouter } from './routes/transactions';
import { walletsRouter } from './routes/wallets';

export const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get('/api/v1/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'montra-api',
    framework: 'express',
    database: 'sqlite',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/wallets', walletsRouter);
app.use('/api/v1/transactions', transactionsRouter);
app.use('/api/v1/budgets', budgetsRouter);
app.use('/api/v1/goals', goalsRouter);
app.use('/api/v1/analytics', analyticsRouter);
app.use('/api/v1/sync', syncRouter);

// Global error handler
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  res.status(err?.status || 500).json({
    message: err?.message || 'Internal server error',
  });
});

const port = Number(process.env.PORT) || 3001;
app.listen(port, () => {
  console.log(`Montra Express + SQLite API running on http://localhost:${port}/api/v1`);
});

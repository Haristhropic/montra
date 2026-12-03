import { Budget, OutboxOperation, SavingGoal, Transaction, Wallet } from '../types/finance';

export interface LocalSnapshot {
  wallets: Wallet[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingGoal[];
  outbox: OutboxOperation[];
}

const WEB_STORAGE_KEY = 'montra_local_sqlite_snapshot_v1';

export async function persistLocalSnapshot(snapshot: LocalSnapshot): Promise<void> {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(snapshot));
  }
}

export async function loadLocalSnapshot(): Promise<LocalSnapshot | null> {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(WEB_STORAGE_KEY);
  return raw ? (JSON.parse(raw) as LocalSnapshot) : null;
}

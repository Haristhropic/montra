import { Budget, OutboxOperation, SavingGoal, Transaction, Wallet } from '../types/finance';

export interface LocalSnapshot {
  wallets: Wallet[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingGoal[];
  outbox: OutboxOperation[];
}

let dbPromise: Promise<any> | null = null;
let memoryFallback: LocalSnapshot | null = null;

async function getSqliteDb(): Promise<any | null> {
  if (!dbPromise) {
    dbPromise = (async () => {
      try {
        // Lazy import prevents Expo Router route-scanning from evaluating
        // expo-sqlite's native module at top-level before ExpoContext is ready.
        const SQLite = await import('expo-sqlite');
        const db = await SQLite.openDatabaseAsync('montra.db');
        await db.execAsync(`
          CREATE TABLE IF NOT EXISTS kv_store (
            key TEXT PRIMARY KEY NOT NULL,
            value TEXT NOT NULL,
            updated_at TEXT NOT NULL
          );
        `);
        return db;
      } catch (err) {
        console.warn('SQLite unavailable, using memory fallback:', err);
        return null;
      }
    })();
  }
  return dbPromise;
}

export async function persistLocalSnapshot(snapshot: LocalSnapshot): Promise<void> {
  memoryFallback = snapshot;
  try {
    const db = await getSqliteDb();
    if (!db) return;
    await db.runAsync(
      'INSERT OR REPLACE INTO kv_store (key, value, updated_at) VALUES (?, ?, ?)',
      ['snapshot', JSON.stringify(snapshot), new Date().toISOString()],
    );
  } catch (err) {
    console.warn('SQLite persist failed:', err);
  }
}

export async function loadLocalSnapshot(): Promise<LocalSnapshot | null> {
  try {
    const db = await getSqliteDb();
    if (!db) return memoryFallback;
    const row = (await db.getFirstAsync(
      'SELECT value FROM kv_store WHERE key = ?',
      ['snapshot'],
    )) as { value: string } | null;
    return row?.value ? (JSON.parse(row.value) as LocalSnapshot) : memoryFallback;
  } catch (err) {
    console.warn('SQLite load failed:', err);
    return memoryFallback;
  }
}

import { create } from 'zustand';
import { apiClient } from '../api/client';
import { loadLocalSnapshot, persistLocalSnapshot } from '../storage/localDb';
import {
  loadAuthToken,
  loadStoredUser,
  saveAuthToken,
  saveStoredUser,
} from '../storage/secureTokens';
import { ThemeMode } from '../theme/tokens';
import {
  Budget,
  OutboxOperation,
  ReportingPeriod,
  SavingGoal,
  Transaction,
  TransactionType,
  UserProfile,
  Wallet,
  WalletType,
} from '../types/finance';

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const SEED_WALLETS: Wallet[] = [
  { id: 'w-bca', name: 'Bank BCA', type: 'BANK', currency: 'IDR', openingBalance: 6500000, icon: '🏦', color: '#173B2F', isArchived: false },
  { id: 'w-gopay', name: 'GoPay', type: 'EWALLET', currency: 'IDR', openingBalance: 850000, icon: '📱', color: '#173B2F', isArchived: false },
  { id: 'w-cash', name: 'Cash', type: 'CASH', currency: 'IDR', openingBalance: 450000, icon: '💵', color: '#173B2F', isArchived: false },
];

const SEED_TRANSACTIONS: Transaction[] = [
  { id: 'tx-1', type: 'INCOME', amount: 9500000, walletId: 'w-bca', category: 'Salary', occurredAt: '2026-12-01T09:00:00.000Z', description: 'Monthly Salary', notes: 'December payroll' },
  { id: 'tx-2', type: 'TRANSFER', amount: 1500000, walletId: 'w-bca', destWalletId: 'w-gopay', category: 'Transfer', occurredAt: '2026-12-01T10:30:00.000Z', description: 'Top up GoPay', notes: 'Weekly e-wallet budget' },
  { id: 'tx-3', type: 'EXPENSE', amount: 1250000, walletId: 'w-bca', category: 'Bills', occurredAt: '2026-12-01T14:00:00.000Z', description: 'Apartment & Wi-Fi', notes: 'Monthly utilities' },
  { id: 'tx-4', type: 'EXPENSE', amount: 78000, walletId: 'w-gopay', category: 'Food', occurredAt: '2026-12-02T12:15:00.000Z', description: 'Nasi Padang & Coffee', notes: 'Lunch near office' },
  { id: 'tx-5', type: 'EXPENSE', amount: 42000, walletId: 'w-gopay', category: 'Transportation', occurredAt: '2026-12-02T08:40:00.000Z', description: 'GoRide Commute', notes: '' },
  { id: 'tx-6', type: 'EXPENSE', amount: 340000, walletId: 'w-bca', category: 'Shopping', occurredAt: '2026-11-29T15:00:00.000Z', description: 'Uniqlo Essentials', notes: '' },
  { id: 'tx-7', type: 'EXPENSE', amount: 165000, walletId: 'w-cash', category: 'Food', occurredAt: '2026-11-28T10:00:00.000Z', description: 'Groceries Market', notes: 'Fruits & vegetables' },
  { id: 'tx-8', type: 'INCOME', amount: 1200000, walletId: 'w-bca', category: 'Freelance', occurredAt: '2026-11-25T16:00:00.000Z', description: 'UI Consulting', notes: 'Landing page audit' },
];

const SEED_BUDGETS: Budget[] = [
  { id: 'b-overall', category: 'Overall', limit: 4500000, currency: 'IDR' },
  { id: 'b-food', category: 'Food', limit: 1500000, currency: 'IDR' },
  { id: 'b-bills', category: 'Bills', limit: 1400000, currency: 'IDR' },
  { id: 'b-transport', category: 'Transportation', limit: 500000, currency: 'IDR' },
];

const SEED_GOALS: SavingGoal[] = [
  { id: 'g-1', name: 'Emergency Fund', targetAmount: 25000000, allocatedAmount: 11500000, currency: 'IDR', targetDate: '2027-06-30', status: 'ACTIVE' },
  { id: 'g-2', name: 'MacBook Air M4', targetAmount: 18000000, allocatedAmount: 4200000, currency: 'IDR', targetDate: '2027-03-01', status: 'ACTIVE' },
  { id: 'g-3', name: 'Bali Weekend Trip', targetAmount: 3500000, allocatedAmount: 3500000, currency: 'IDR', targetDate: '2026-11-15', status: 'COMPLETED' },
];

interface AppState {
  hydrated: boolean;
  theme: ThemeMode;
  hideBalances: boolean;
  isOffline: boolean;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  syncError: string | null;
  period: ReportingPeriod;
  activityWalletFilter: string;
  biometricLock: boolean;
  budgetAlerts: boolean;

  user: UserProfile | null;
  accessToken: string | null;

  wallets: Wallet[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: SavingGoal[];
  outbox: OutboxOperation[];

  hydrate: () => Promise<void>;
  toggleTheme: () => void;
  toggleHideBalances: () => void;
  toggleOffline: () => void;
  toggleBiometricLock: () => void;
  toggleBudgetAlerts: () => void;
  setPeriod: (period: ReportingPeriod) => void;
  setActivityWalletFilter: (walletId: string) => void;

  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  loginDemoOffline: (name?: string, email?: string) => Promise<void>;
  logout: () => Promise<void>;

  addWallet: (input: { name: string; type: WalletType; openingBalance: number }) => Promise<void>;
  addTransaction: (input: {
    type: TransactionType;
    amount: number;
    walletId: string;
    destWalletId?: string;
    category: string;
    occurredAt: string;
    description?: string;
    notes?: string;
  }) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  upsertBudget: (input: { category: string; limit: number }) => Promise<void>;
  addGoal: (input: { name: string; targetAmount: number; targetDate?: string }) => Promise<void>;
  adjustGoal: (goalId: string, type: 'CONTRIBUTION' | 'WITHDRAWAL', amount: number) => Promise<void>;
  syncNow: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => {
  const persistState = async () => {
    const s = get();
    await persistLocalSnapshot({
      wallets: s.wallets,
      transactions: s.transactions,
      budgets: s.budgets,
      goals: s.goals,
      outbox: s.outbox,
    });
  };

  return {
    hydrated: false,
    theme: 'light',
    hideBalances: false,
    isOffline: false,
    isSyncing: false,
    lastSyncedAt: null,
    syncError: null,
    period: 'monthly',
    activityWalletFilter: 'ALL',
    biometricLock: true,
    budgetAlerts: true,

    user: null,
    accessToken: null,

    wallets: SEED_WALLETS,
    transactions: SEED_TRANSACTIONS,
    budgets: SEED_BUDGETS,
    goals: SEED_GOALS,
    outbox: [],

    hydrate: async () => {
      const [token, userJson, snapshot] = await Promise.all([
        loadAuthToken(),
        loadStoredUser(),
        loadLocalSnapshot(),
      ]);

      if (token) apiClient.setToken(token);

      set({
        hydrated: true,
        accessToken: token,
        user: userJson ? (JSON.parse(userJson) as UserProfile) : null,
        ...(snapshot
          ? {
              wallets: snapshot.wallets.length ? snapshot.wallets : SEED_WALLETS,
              transactions: snapshot.transactions,
              budgets: snapshot.budgets,
              goals: snapshot.goals,
              outbox: snapshot.outbox,
            }
          : {}),
      });

      if (token && !get().isOffline) {
        get().syncNow().catch(() => {});
      }
    },

    toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
    toggleHideBalances: () => set((s) => ({ hideBalances: !s.hideBalances })),
    toggleOffline: () => {
      const next = !get().isOffline;
      set({ isOffline: next });
      if (!next && get().accessToken && get().outbox.length > 0) {
        get().syncNow().catch(() => {});
      }
    },
    toggleBiometricLock: () => set((s) => ({ biometricLock: !s.biometricLock })),
    toggleBudgetAlerts: () => set((s) => ({ budgetAlerts: !s.budgetAlerts })),
    setPeriod: (period) => set({ period }),
    setActivityWalletFilter: (activityWalletFilter) => set({ activityWalletFilter }),

    loginWithEmail: async (email, password) => {
      const res = await apiClient.login({ email, password });
      apiClient.setToken(res.accessToken);
      await Promise.all([
        saveAuthToken(res.accessToken),
        saveStoredUser(JSON.stringify(res.user)),
      ]);
      set({ accessToken: res.accessToken, user: res.user, syncError: null });
      await get().syncNow();
    },

    registerWithEmail: async (name, email, password) => {
      const res = await apiClient.register({ name, email, password });
      apiClient.setToken(res.accessToken);
      await Promise.all([
        saveAuthToken(res.accessToken),
        saveStoredUser(JSON.stringify(res.user)),
      ]);
      set({ accessToken: res.accessToken, user: res.user, syncError: null });
      await get().syncNow();
    },

    loginDemoOffline: async (name = 'Alya Rahmawati', email = 'alya.rahma@gmail.com') => {
      const demoUser: UserProfile = {
        id: 'local-demo-user',
        name,
        email,
        preferredCurrency: 'IDR',
      };
      await saveStoredUser(JSON.stringify(demoUser));
      set({ user: demoUser, accessToken: null, isOffline: true });
      await persistState();
    },

    logout: async () => {
      apiClient.setToken(null);
      await Promise.all([saveAuthToken(null), saveStoredUser(null)]);
      set({ user: null, accessToken: null, syncError: null });
    },

    addWallet: async ({ name, type, openingBalance }) => {
      const icon = type === 'BANK' ? '🏦' : type === 'EWALLET' ? '📱' : '💵';
      const wallet: Wallet = {
        id: uid('w'),
        name,
        type,
        currency: 'IDR',
        openingBalance,
        icon,
        color: '#173B2F',
        isArchived: false,
      };
      const op: OutboxOperation = {
        operationId: uid('op'),
        entityType: 'wallet',
        action: 'create',
        payload: { name, type, openingBalance, icon, currency: 'IDR' },
        createdAt: new Date().toISOString(),
      };
      set((s) => ({ wallets: [...s.wallets, wallet], outbox: [...s.outbox, op] }));
      await persistState();
      if (!get().isOffline && get().accessToken) {
        get().syncNow().catch(() => {});
      }
    },

    addTransaction: async (input) => {
      const opId = uid('op');
      const tx: Transaction = {
        id: uid('tx'),
        type: input.type,
        amount: Math.round(input.amount),
        walletId: input.walletId,
        destWalletId: input.type === 'TRANSFER' ? input.destWalletId : null,
        category: input.type === 'TRANSFER' ? 'Transfer' : input.category,
        occurredAt: input.occurredAt,
        description: input.description || null,
        notes: input.notes || null,
        clientOperationId: opId,
      };
      const op: OutboxOperation = {
        operationId: opId,
        entityType: 'transaction',
        action: 'create',
        payload: {
          type: tx.type,
          amount: tx.amount,
          walletId: tx.walletId,
          destWalletId: tx.destWalletId ?? undefined,
          category: tx.category,
          occurredAt: tx.occurredAt,
          description: tx.description ?? undefined,
          notes: tx.notes ?? undefined,
        },
        createdAt: new Date().toISOString(),
      };
      set((s) => ({
        transactions: [tx, ...s.transactions],
        outbox: [...s.outbox, op],
      }));
      await persistState();
      if (!get().isOffline && get().accessToken) {
        get().syncNow().catch(() => {});
      }
    },

    deleteTransaction: async (id) => {
      const op: OutboxOperation = {
        operationId: uid('op'),
        entityType: 'transaction',
        action: 'delete',
        payload: { id },
        createdAt: new Date().toISOString(),
      };
      set((s) => ({
        transactions: s.transactions.map((t) =>
          t.id === id ? { ...t, deletedAt: new Date().toISOString() } : t,
        ),
        outbox: [...s.outbox, op],
      }));
      await persistState();
      if (!get().isOffline && get().accessToken) {
        get().syncNow().catch(() => {});
      }
    },

    upsertBudget: async ({ category, limit }) => {
      const op: OutboxOperation = {
        operationId: uid('op'),
        entityType: 'budget',
        action: 'create',
        payload: { category, limit: Math.round(limit) },
        createdAt: new Date().toISOString(),
      };
      set((s) => {
        const exists = s.budgets.some((b) => b.category === category);
        const budgets = exists
          ? s.budgets.map((b) => (b.category === category ? { ...b, limit } : b))
          : [...s.budgets, { id: uid('b'), category, limit, currency: 'IDR' }];
        return { budgets, outbox: [...s.outbox, op] };
      });
      await persistState();
      if (!get().isOffline && get().accessToken) {
        get().syncNow().catch(() => {});
      }
    },

    addGoal: async ({ name, targetAmount, targetDate }) => {
      const goal: SavingGoal = {
        id: uid('g'),
        name,
        targetAmount: Math.round(targetAmount),
        allocatedAmount: 0,
        currency: 'IDR',
        targetDate: targetDate || null,
        status: 'ACTIVE',
      };
      const op: OutboxOperation = {
        operationId: uid('op'),
        entityType: 'goal',
        action: 'create',
        payload: { name, targetAmount: goal.targetAmount, targetDate },
        createdAt: new Date().toISOString(),
      };
      set((s) => ({ goals: [...s.goals, goal], outbox: [...s.outbox, op] }));
      await persistState();
      if (!get().isOffline && get().accessToken) {
        get().syncNow().catch(() => {});
      }
    },

    adjustGoal: async (goalId, type, amount) => {
      const op: OutboxOperation = {
        operationId: uid('op'),
        entityType: 'goal',
        action: 'contribute',
        payload: { goalId, type, amount },
        createdAt: new Date().toISOString(),
      };
      set((s) => ({
        goals: s.goals.map((g) => {
          if (g.id !== goalId) return g;
          const next =
            type === 'CONTRIBUTION'
              ? g.allocatedAmount + amount
              : Math.max(0, g.allocatedAmount - amount);
          return {
            ...g,
            allocatedAmount: next,
            status: next >= g.targetAmount ? 'COMPLETED' : 'ACTIVE',
          };
        }),
        outbox: [...s.outbox, op],
      }));
      await persistState();
      if (!get().isOffline && get().accessToken) {
        get().syncNow().catch(() => {});
      }
    },

    syncNow: async () => {
      const s = get();
      if (s.isOffline || !s.accessToken || s.isSyncing) return;

      set({ isSyncing: true, syncError: null });
      try {
        if (s.outbox.length > 0) {
          const res = await apiClient.pushSync(s.outbox);
          const ackSet = new Set(res.acknowledged);
          const remaining = get().outbox.filter((o) => !ackSet.has(o.operationId));
          set({
            wallets: res.snapshot.wallets.length ? res.snapshot.wallets : get().wallets,
            transactions: res.snapshot.transactions,
            budgets: res.snapshot.budgets,
            goals: res.snapshot.goals,
            outbox: remaining,
            lastSyncedAt: res.snapshot.syncedAt,
            isSyncing: false,
          });
        } else {
          const snapshot = await apiClient.pullSync();
          set({
            wallets: snapshot.wallets.length ? snapshot.wallets : get().wallets,
            transactions: snapshot.transactions.length ? snapshot.transactions : get().transactions,
            budgets: snapshot.budgets.length ? snapshot.budgets : get().budgets,
            goals: snapshot.goals.length ? snapshot.goals : get().goals,
            lastSyncedAt: snapshot.syncedAt,
            isSyncing: false,
          });
        }
        await persistState();
      } catch (err: any) {
        set({
          isSyncing: false,
          syncError: err?.message || 'Unable to reach Montra backend',
        });
      }
    },
  };
});

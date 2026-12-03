export type WalletType = 'CASH' | 'BANK' | 'EWALLET';
export type TransactionType = 'INCOME' | 'EXPENSE' | 'TRANSFER';
export type GoalStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
export type ReportingPeriod = 'weekly' | 'monthly' | 'yearly' | 'custom';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  preferredCurrency: string;
}

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  currency: string;
  openingBalance: number;
  icon: string;
  color: string;
  isArchived: boolean;
  balance?: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number; // Integer IDR
  walletId: string;
  destWalletId?: string | null;
  category: string;
  occurredAt: string; // ISO date string
  description?: string | null;
  notes?: string | null;
  clientOperationId?: string | null;
  deletedAt?: string | null;
}

export interface Budget {
  id: string;
  category: string;
  limit: number;
  currency: string;
  startDate?: string;
  endDate?: string;
}

export interface SavingGoal {
  id: string;
  name: string;
  targetAmount: number;
  allocatedAmount: number;
  currency: string;
  targetDate?: string | null;
  status: GoalStatus;
}

export interface OutboxOperation {
  operationId: string;
  entityType: 'wallet' | 'transaction' | 'budget' | 'goal';
  action: 'create' | 'delete' | 'contribute';
  payload: Record<string, any>;
  createdAt: string;
}

export const DEFAULT_CATEGORIES = {
  EXPENSE: [
    { id: 'Food', label: 'Food', icon: '🍽️' },
    { id: 'Transportation', label: 'Transport', icon: '🚌' },
    { id: 'Shopping', label: 'Shopping', icon: '🛍️' },
    { id: 'Entertainment', label: 'Fun', icon: '🎬' },
    { id: 'Education', label: 'Education', icon: '📚' },
    { id: 'Health', label: 'Health', icon: '🩺' },
    { id: 'Bills', label: 'Bills', icon: '⚡' },
    { id: 'Other', label: 'Other', icon: '📦' },
  ],
  INCOME: [
    { id: 'Salary', label: 'Salary', icon: '💼' },
    { id: 'Allowance', label: 'Allowance', icon: '🪙' },
    { id: 'Business', label: 'Business', icon: '🏪' },
    { id: 'Freelance', label: 'Freelance', icon: '💻' },
    { id: 'Investment Return', label: 'Invest', icon: '📈' },
    { id: 'Gift', label: 'Gift', icon: '🎁' },
    { id: 'Other', label: 'Other', icon: '✨' },
  ],
} as const;

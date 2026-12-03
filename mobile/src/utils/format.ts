import { DEFAULT_CATEGORIES, Transaction, TransactionType, Wallet } from '../types/finance';

export function formatIDR(
  amount: number,
  options?: { hidden?: boolean; withSign?: boolean; type?: TransactionType },
): string {
  if (options?.hidden) return 'Rp •••••••';
  const abs = Math.abs(Math.round(amount));
  const formatted = 'Rp ' + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (!options?.withSign) return amount < 0 ? `- ${formatted}` : formatted;
  if (options.type === 'INCOME') return `+ ${formatted}`;
  if (options.type === 'EXPENSE') return `- ${formatted}`;
  return `⇄ ${formatted}`;
}

export function getCategoryIcon(category: string, type: TransactionType): string {
  if (type === 'TRANSFER') return '⇄';
  const list = type === 'INCOME' ? DEFAULT_CATEGORIES.INCOME : DEFAULT_CATEGORIES.EXPENSE;
  return list.find((c) => c.id === category)?.icon ?? '💳';
}

export function getWalletIcon(type: Wallet['type']): string {
  if (type === 'BANK') return '🏦';
  if (type === 'EWALLET') return '📱';
  return '💵';
}

// PRD 7.2: Wallet Balance = Opening Balance + Income - Expenses + Transfer Credits - Transfer Debits
export function computeWalletBalance(wallet: Wallet, transactions: Transaction[]): number {
  let bal = wallet.openingBalance;
  for (const tx of transactions) {
    if (tx.deletedAt) continue;
    if (tx.type === 'INCOME' && tx.walletId === wallet.id) bal += tx.amount;
    if (tx.type === 'EXPENSE' && tx.walletId === wallet.id) bal -= tx.amount;
    if (tx.type === 'TRANSFER') {
      if (tx.walletId === wallet.id) bal -= tx.amount;
      if (tx.destWalletId === wallet.id) bal += tx.amount;
    }
  }
  return bal;
}

export function formatShortDate(iso: string): string {
  return iso.slice(0, 10);
}

import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TransactionDetailModal } from '../../src/components/TransactionDetailModal';
import { useAppStore } from '../../src/store/useAppStore';
import { getPalette } from '../../src/theme/tokens';
import { Transaction, TransactionType } from '../../src/types/finance';
import { formatIDR, formatShortDate, getCategoryIcon } from '../../src/utils/format';

export default function ActivityScreen() {
  const {
    theme,
    wallets,
    transactions,
    hideBalances,
    activityWalletFilter,
    setActivityWalletFilter,
  } = useAppStore();
  const c = getPalette(theme);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | TransactionType>('ALL');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((t) => !t.deletedAt)
      .filter((t) => typeFilter === 'ALL' || t.type === typeFilter)
      .filter(
        (t) =>
          activityWalletFilter === 'ALL' ||
          t.walletId === activityWalletFilter ||
          t.destWalletId === activityWalletFilter,
      )
      .filter((t) => {
        if (!q) return true;
        const w = wallets.find((x) => x.id === t.walletId);
        return (
          (t.description || '').toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (w?.name || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  }, [transactions, search, typeFilter, activityWalletFilter, wallets]);

  const groupedDates = useMemo(() => {
    const groups: Record<string, Transaction[]> = {};
    for (const tx of filtered) {
      const dateKey = formatShortDate(tx.occurredAt);
      groups[dateKey] = groups[dateKey] || [];
      groups[dateKey].push(tx);
    }
    return Object.keys(groups)
      .sort((a, b) => b.localeCompare(a))
      .map((date) => ({ date, items: groups[date] }));
  }, [filtered]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={styles.container}
    >
      <View style={[styles.searchBox, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Ionicons name="search-outline" size={18} color={c.textSubtle} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search description, category, or wallet..."
          placeholderTextColor={c.textSubtle}
          style={[styles.searchInput, { color: c.text }]}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {(['ALL', 'EXPENSE', 'INCOME', 'TRANSFER'] as const).map((t) => {
          const active = typeFilter === t;
          return (
            <Pressable
              key={t}
              onPress={() => setTypeFilter(t)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? c.primary : c.surface,
                  borderColor: active ? c.primary : c.border,
                },
              ]}
            >
              <Text style={{ color: active ? '#FFF' : c.textMuted, fontSize: 12.5, fontWeight: '600' }}>
                {t === 'ALL' ? 'All' : t.charAt(0) + t.slice(1).toLowerCase()}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        <Pressable
          onPress={() => setActivityWalletFilter('ALL')}
          style={[
            styles.chip,
            {
              backgroundColor: activityWalletFilter === 'ALL' ? c.primary : c.surface,
              borderColor: activityWalletFilter === 'ALL' ? c.primary : c.border,
            },
          ]}
        >
          <Text
            style={{
              color: activityWalletFilter === 'ALL' ? '#FFF' : c.textMuted,
              fontSize: 12.5,
              fontWeight: '600',
            }}
          >
            All Wallets
          </Text>
        </Pressable>
        {wallets.map((w) => {
          const active = activityWalletFilter === w.id;
          return (
            <Pressable
              key={w.id}
              onPress={() => setActivityWalletFilter(w.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? c.primary : c.surface,
                  borderColor: active ? c.primary : c.border,
                },
              ]}
            >
              <Text style={{ color: active ? '#FFF' : c.textMuted, fontSize: 12.5, fontWeight: '600' }}>
                {w.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {groupedDates.length === 0 ? (
        <View style={[styles.emptyCard, { backgroundColor: c.surface, borderColor: c.borderStrong }]}>
          <Text style={[styles.emptyTitle, { color: c.text }]}>No matching transactions</Text>
          <Text style={[styles.emptyDesc, { color: c.textMuted }]}>
            Try clearing your search or changing the active filters.
          </Text>
        </View>
      ) : (
        <View style={{ gap: 14 }}>
          {groupedDates.map((group) => (
            <View key={group.date} style={{ gap: 8 }}>
              <Text style={[styles.dateHeader, { color: c.textSubtle }]}>
                {group.date === '2026-12-02' ? `TODAY · ${group.date}` : group.date}
              </Text>
              {group.items.map((tx) => {
                const w = wallets.find((x) => x.id === tx.walletId);
                const dw = tx.destWalletId ? wallets.find((x) => x.id === tx.destWalletId) : null;
                const amountColor =
                  tx.type === 'INCOME'
                    ? c.positiveText
                    : tx.type === 'EXPENSE'
                      ? c.negativeText
                      : c.transfer;
                const iconBg =
                  tx.type === 'INCOME'
                    ? c.positiveBg
                    : tx.type === 'EXPENSE'
                      ? c.negativeBg
                      : c.transferBg;
                return (
                  <Pressable
                    key={tx.id}
                    onPress={() => setSelectedTx(tx)}
                    style={[styles.txRow, { backgroundColor: c.surface, borderColor: c.border }]}
                  >
                    <View style={[styles.txIcon, { backgroundColor: iconBg }]}>
                      <Text style={{ fontSize: 16 }}>{getCategoryIcon(tx.category, tx.type)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.txTitle, { color: c.text }]} numberOfLines={1}>
                        {tx.description || tx.category}
                      </Text>
                      <Text style={[styles.txMeta, { color: c.textMuted }]}>
                        {tx.category} · {w?.name || 'Wallet'}
                        {dw ? ` → ${dw.name}` : ''}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.txAmount, { color: amountColor }]}>
                        {formatIDR(tx.amount, { hidden: hideBalances, withSign: true, type: tx.type })}
                      </Text>
                      <Text style={[styles.txDate, { color: c.textSubtle }]}>
                        {formatShortDate(tx.occurredAt)}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      )}

      <TransactionDetailModal transaction={selectedTx} onClose={() => setSelectedTx(null)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 100, gap: 14 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 44,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, fontSize: 14, height: '100%' },
  chipRow: { gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  dateHeader: { fontSize: 11.5, fontWeight: '700', letterSpacing: 0.6, marginTop: 2 },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1 },
  txIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  txTitle: { fontSize: 14, fontWeight: '600' },
  txMeta: { fontSize: 12, marginTop: 2 },
  txAmount: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  txDate: { fontSize: 11, marginTop: 2 },
  emptyCard: { padding: 28, borderRadius: 18, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', gap: 6 },
  emptyTitle: { fontSize: 15, fontWeight: '700' },
  emptyDesc: { fontSize: 13, textAlign: 'center' },
});

import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { TransactionDetailModal } from '../../src/components/TransactionDetailModal';
import { useAppStore } from '../../src/store/useAppStore';
import { getPalette } from '../../src/theme/tokens';
import { Transaction, WalletType } from '../../src/types/finance';
import {
  computeWalletBalance,
  formatIDR,
  formatShortDate,
  getCategoryIcon,
  getWalletIcon,
} from '../../src/utils/format';

export default function HomeScreen() {
  const router = useRouter();
  const {
    theme,
    wallets,
    transactions,
    budgets,
    goals,
    hideBalances,
    isOffline,
    outbox,
    toggleHideBalances,
    addWallet,
    setActivityWalletFilter,
  } = useAppStore();
  const c = getPalette(theme);

  const [walletModal, setWalletModal] = useState(false);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [wName, setWName] = useState('');
  const [wType, setWType] = useState<WalletType>('BANK');
  const [wOpening, setWOpening] = useState('0');

  const activeWallets = wallets.filter((w) => !w.isArchived);
  const activeTxs = transactions.filter((t) => !t.deletedAt);
  const monthTxs = activeTxs.filter((t) => t.occurredAt.startsWith('2026-12'));

  const totalBalance = activeWallets.reduce(
    (sum, w) => sum + computeWalletBalance(w, activeTxs),
    0,
  );
  const monthIncome = monthTxs
    .filter((t) => t.type === 'INCOME')
    .reduce((s, t) => s + t.amount, 0);
  const monthExpense = monthTxs
    .filter((t) => t.type === 'EXPENSE')
    .reduce((s, t) => s + t.amount, 0);

  const overallBudget = budgets.find((b) => b.category === 'Overall') || budgets[0];
  const budgetPct = overallBudget
    ? Math.round((monthExpense / overallBudget.limit) * 100)
    : 0;
  const activeGoal = goals.find((g) => g.status === 'ACTIVE') || goals[0];
  const recentTxs = [...activeTxs]
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
    .slice(0, 4);

  const handleCreateWallet = async () => {
    if (!wName.trim()) return;
    await addWallet({
      name: wName.trim(),
      type: wType,
      openingBalance: parseInt(wOpening, 10) || 0,
    });
    setWName('');
    setWOpening('0');
    setWalletModal(false);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={styles.container}
    >
      {isOffline && (
        <View style={[styles.offlineBanner, { backgroundColor: c.warningBg }]}>
          <Text style={[styles.offlineText, { color: c.warningText }]}>
            Offline mode — saving to local SQLite ({outbox.length} queued)
          </Text>
        </View>
      )}

      {/* Total Balance Card */}
      <View style={[styles.balanceCard, { backgroundColor: c.primary }]}>
        <View style={styles.balanceDecor} pointerEvents="none" />
        <View style={styles.balanceTop}>
          <View>
            <View style={styles.balanceLabelRow}>
              <Text style={styles.balanceLabel}>Total Balance</Text>
              <View style={styles.currencyPill}>
                <Text style={styles.currencyPillText}>IDR</Text>
              </View>
            </View>
            <Text style={styles.balanceAmount}>
              {formatIDR(totalBalance, { hidden: hideBalances })}
            </Text>
            <Text style={styles.balanceSub}>Across active wallets · Dec 2026</Text>
          </View>
          <Pressable
            onPress={toggleHideBalances}
            style={styles.eyeBtn}
            accessibilityLabel="Hide or show balances"
          >
            <Ionicons
              name={hideBalances ? 'eye-off-outline' : 'eye-outline'}
              size={18}
              color="#FFF"
            />
          </Pressable>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <View style={[styles.statIcon, { backgroundColor: 'rgba(106,155,120,0.28)' }]}>
              <Text style={{ color: '#B4E2C0', fontWeight: '700' }}>+</Text>
            </View>
            <View>
              <Text style={styles.statLabel}>Monthly Income</Text>
              <Text style={styles.statValue}>
                {formatIDR(monthIncome, { hidden: hideBalances })}
              </Text>
            </View>
          </View>

          <View style={styles.statItem}>
            <View style={[styles.statIcon, { backgroundColor: 'rgba(217,130,107,0.28)' }]}>
              <Text style={{ color: '#FFC3B3', fontWeight: '700' }}>-</Text>
            </View>
            <View>
              <Text style={styles.statLabel}>Monthly Expenses</Text>
              <Text style={styles.statValue}>
                {formatIDR(monthExpense, { hidden: hideBalances })}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Wallets Summary */}
      <View>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: c.text }]}>My Wallets</Text>
          <Pressable onPress={() => router.push({ pathname: '/add-transaction', params: { type: 'TRANSFER' } })}>
            <Text style={[styles.sectionLink, { color: theme === 'dark' ? c.positiveText : c.primary }]}>
              Transfer ⇄
            </Text>
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.walletStrip}>
          {activeWallets.map((w) => (
            <Pressable
              key={w.id}
              onPress={() => {
                setActivityWalletFilter(w.id);
                router.push('/(tabs)/activity');
              }}
              style={[styles.walletCard, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <View style={styles.walletTop}>
                <View style={[styles.walletIconBox, { backgroundColor: c.secondary }]}>
                  <Text>{w.icon || getWalletIcon(w.type)}</Text>
                </View>
                <Text style={[styles.walletType, { color: c.textSubtle }]}>{w.type}</Text>
              </View>
              <Text style={[styles.walletName, { color: c.text }]}>{w.name}</Text>
              <Text style={[styles.walletBal, { color: c.text }]}>
                {formatIDR(computeWalletBalance(w, activeTxs), { hidden: hideBalances })}
              </Text>
            </Pressable>
          ))}

          <Pressable
            onPress={() => setWalletModal(true)}
            style={[styles.walletCard, styles.walletAddCard, { borderColor: c.borderStrong }]}
          >
            <Text style={{ fontSize: 20, color: c.textMuted }}>+</Text>
            <Text style={{ fontSize: 12.5, fontWeight: '600', color: c.textMuted }}>Add Wallet</Text>
          </Pressable>
        </ScrollView>
      </View>

      {/* Monthly Budget Preview */}
      {overallBudget && (
        <View>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>Monthly Budget</Text>
            <Pressable onPress={() => router.push('/(tabs)/insights')}>
              <Text style={[styles.sectionLink, { color: theme === 'dark' ? c.positiveText : c.primary }]}>
                See all
              </Text>
            </Pressable>
          </View>
          <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.cardTitle, { color: c.text }]}>{overallBudget.category} Budget</Text>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor:
                      budgetPct >= 100 ? c.negativeBg : budgetPct >= 80 ? c.warningBg : c.positiveBg,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusBadgeText,
                    {
                      color:
                        budgetPct >= 100
                          ? c.negativeText
                          : budgetPct >= 80
                            ? c.warningText
                            : c.positiveText,
                    },
                  ]}
                >
                  {budgetPct >= 100 ? '100% Exceeded' : budgetPct >= 80 ? '80% Warning' : 'On Track'}
                </Text>
              </View>
            </View>
            <View style={[styles.progressTrack, { backgroundColor: c.surfaceSubtle }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.min(100, budgetPct)}%`,
                    backgroundColor:
                      budgetPct >= 100 ? c.negative : budgetPct >= 80 ? c.warning : c.positive,
                  },
                ]}
              />
            </View>
            <View style={styles.rowBetween}>
              <Text style={[styles.mutedSmall, { color: c.textMuted }]}>
                Spent: {formatIDR(monthExpense, { hidden: hideBalances })}
              </Text>
              <Text style={[styles.mutedSmall, { color: c.textMuted }]}>
                Limit: {formatIDR(overallBudget.limit, { hidden: hideBalances })} ({budgetPct}%)
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Saving Goal Preview */}
      {activeGoal && (
        <View>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: c.text }]}>Saving Goals</Text>
            <Pressable onPress={() => router.push('/(tabs)/goals')}>
              <Text style={[styles.sectionLink, { color: theme === 'dark' ? c.positiveText : c.primary }]}>
                Manage
              </Text>
            </Pressable>
          </View>
          <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.cardTitle, { color: c.text }]}>🎯 {activeGoal.name}</Text>
              <View style={[styles.statusBadge, { backgroundColor: c.surfaceSubtle }]}>
                <Text style={[styles.statusBadgeText, { color: c.textMuted, fontVariant: ['tabular-nums'] }]}>
                  {Math.min(100, Math.round((activeGoal.allocatedAmount / activeGoal.targetAmount) * 100))}%
                </Text>
              </View>
            </View>
            <View style={[styles.progressTrack, { backgroundColor: c.surfaceSubtle }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.min(100, Math.round((activeGoal.allocatedAmount / activeGoal.targetAmount) * 100))}%`,
                    backgroundColor: c.positive,
                  },
                ]}
              />
            </View>
            <View style={styles.rowBetween}>
              <Text style={[styles.mutedSmall, { color: c.textMuted }]}>
                {formatIDR(activeGoal.allocatedAmount, { hidden: hideBalances })} saved
              </Text>
              <Text style={[styles.mutedSmall, { color: c.textMuted }]}>
                Target: {formatIDR(activeGoal.targetAmount, { hidden: hideBalances })}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Recent Transactions */}
      <View>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: c.text }]}>Recent Transactions</Text>
          <Pressable
            onPress={() => {
              setActivityWalletFilter('ALL');
              router.push('/(tabs)/activity');
            }}
          >
            <Text style={[styles.sectionLink, { color: theme === 'dark' ? c.positiveText : c.primary }]}>
              View all
            </Text>
          </Pressable>
        </View>
        <View style={{ gap: 8 }}>
          {recentTxs.map((tx) => {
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
      </View>

      {/* Transaction Detail Sheet */}
      <TransactionDetailModal transaction={selectedTx} onClose={() => setSelectedTx(null)} />

      {/* Create Wallet Modal */}
      <Modal visible={walletModal} transparent animationType="slide" onRequestClose={() => setWalletModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.surface }]}>
            <Text style={[styles.modalTitle, { color: c.text }]}>Create Wallet</Text>
            <TextInput
              value={wName}
              onChangeText={setWName}
              placeholder="Wallet Name (e.g. Bank Mandiri, OVO)"
              placeholderTextColor={c.textSubtle}
              style={[styles.input, { borderColor: c.borderStrong, color: c.text }]}
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(['BANK', 'EWALLET', 'CASH'] as WalletType[]).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setWType(t)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: wType === t ? c.primary : c.surfaceSubtle,
                      borderColor: wType === t ? c.primary : c.border,
                    },
                  ]}
                >
                  <Text style={{ color: wType === t ? '#FFF' : c.text, fontWeight: '600', fontSize: 12 }}>
                    {t}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={wOpening}
              onChangeText={setWOpening}
              placeholder="Opening Balance (IDR)"
              keyboardType="numeric"
              placeholderTextColor={c.textSubtle}
              style={[styles.input, { borderColor: c.borderStrong, color: c.text }]}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={() => setWalletModal(false)}
                style={[styles.btnOutline, { borderColor: c.borderStrong, flex: 1 }]}
              >
                <Text style={{ color: c.text, fontWeight: '600' }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleCreateWallet}
                style={[styles.btnPrimary, { backgroundColor: c.primary, flex: 1 }]}
              >
                <Text style={{ color: '#FFF', fontWeight: '700' }}>Save Wallet</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 100, gap: 20 },
  offlineBanner: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12 },
  offlineText: { fontSize: 12, fontWeight: '600' },
  balanceCard: { borderRadius: 28, padding: 20, gap: 16, overflow: 'hidden', position: 'relative' },
  balanceDecor: {
    position: 'absolute',
    top: -40,
    right: -40,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  balanceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  balanceLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  balanceLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '500' },
  currencyPill: { backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 99 },
  currencyPillText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  balanceAmount: { color: '#FFF', fontSize: 30, fontWeight: '800', marginTop: 4, fontVariant: ['tabular-nums'] },
  balanceSub: { color: 'rgba(255,255,255,0.72)', fontSize: 12, marginTop: 2 },
  eyeBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  statsRow: { flexDirection: 'row', gap: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.15)', paddingTop: 14 },
  statItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  statIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  statLabel: { color: 'rgba(255,255,255,0.74)', fontSize: 11 },
  statValue: { color: '#FFF', fontSize: 13.5, fontWeight: '700', fontVariant: ['tabular-nums'] },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 15.5, fontWeight: '700' },
  sectionLink: { fontSize: 13, fontWeight: '600' },
  walletStrip: { gap: 10 },
  walletCard: { width: 150, borderRadius: 16, borderWidth: 1, padding: 14, gap: 6 },
  walletAddCard: { width: 116, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  walletTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  walletIconBox: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  walletType: { fontSize: 10, fontWeight: '700' },
  walletName: { fontSize: 13.5, fontWeight: '600' },
  walletBal: { fontSize: 14.5, fontWeight: '700', fontVariant: ['tabular-nums'] },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardTitle: { fontSize: 14.5, fontWeight: '700' },
  statusBadge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99 },
  statusBadgeText: { fontSize: 11, fontWeight: '700' },
  progressTrack: { height: 8, borderRadius: 99, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 99 },
  mutedSmall: { fontSize: 12, fontVariant: ['tabular-nums'] },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1 },
  txIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  txTitle: { fontSize: 14, fontWeight: '600' },
  txMeta: { fontSize: 12, marginTop: 2 },
  txAmount: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  txDate: { fontSize: 11, marginTop: 2 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 14 },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  input: { height: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 14 },
  chip: { flex: 1, height: 38, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  btnPrimary: { height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnOutline: { height: 46, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

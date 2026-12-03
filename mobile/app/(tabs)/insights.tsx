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
import { useAppStore } from '../../src/store/useAppStore';
import { getPalette } from '../../src/theme/tokens';
import { ReportingPeriod } from '../../src/types/finance';
import { formatIDR, getCategoryIcon } from '../../src/utils/format';

const PERIOD_LABELS: Record<ReportingPeriod, string> = {
  weekly: 'This Week',
  monthly: 'Dec 2026',
  yearly: '2026',
  custom: 'Nov–Dec 2026',
};

export default function InsightsScreen() {
  const { theme, transactions, budgets, period, setPeriod, hideBalances, upsertBudget } =
    useAppStore();
  const c = getPalette(theme);

  const [budgetModal, setBudgetModal] = useState(false);
  const [bCategory, setBCategory] = useState('Food');
  const [bLimit, setBLimit] = useState('1500000');

  const periodTxs = transactions.filter((t) => {
    if (t.deletedAt || t.type === 'TRANSFER') return false;
    if (period === 'weekly') return t.occurredAt >= '2026-12-01';
    if (period === 'monthly') return t.occurredAt.startsWith('2026-12');
    return true;
  });

  const income = periodTxs.filter((t) => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0);
  const expense = periodTxs.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0);
  const netCashFlow = income - expense;
  // PRD 5.6: If income is zero, savings rate must be shown as unavailable
  const savingsRate = income > 0 ? `${Math.round((netCashFlow / income) * 100)}%` : 'Unavailable';
  const days = period === 'weekly' ? 7 : period === 'monthly' ? 30 : 365;
  const avgDaily = Math.round(expense / days);

  const byCat: Record<string, number> = {};
  for (const t of periodTxs.filter((x) => x.type === 'EXPENSE')) {
    byCat[t.category] = (byCat[t.category] || 0) + t.amount;
  }
  const sortedCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);

  // Monthly expenses for budget bars
  const monthExpenseByCat: Record<string, number> = {};
  let monthTotalExpense = 0;
  for (const t of transactions) {
    if (!t.deletedAt && t.type === 'EXPENSE' && t.occurredAt.startsWith('2026-12')) {
      monthTotalExpense += t.amount;
      monthExpenseByCat[t.category] = (monthExpenseByCat[t.category] || 0) + t.amount;
    }
  }

  const chartData = [
    { label: 'Sep', inc: 82, exp: 54 },
    { label: 'Oct', inc: 88, exp: 62 },
    { label: 'Nov', inc: 92, exp: 48 },
    {
      label: 'Dec',
      inc: Math.min(95, Math.max(20, Math.round(income / 120000))),
      exp: Math.min(95, Math.max(12, Math.round(expense / 120000))),
    },
  ];

  const handleSaveBudget = async () => {
    const num = parseInt(bLimit, 10);
    if (!num || num <= 0) return;
    await upsertBudget({ category: bCategory, limit: num });
    setBudgetModal(false);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={styles.container}
    >
      {/* 4-Period Switcher (Weekly, Monthly, Yearly, Custom) */}
      <View style={[styles.segment, { backgroundColor: c.surfaceSubtle, borderColor: c.border }]}>
        {(['weekly', 'monthly', 'yearly', 'custom'] as ReportingPeriod[]).map((p) => {
          const active = period === p;
          return (
            <Pressable
              key={p}
              onPress={() => setPeriod(p)}
              style={[styles.segBtn, active && { backgroundColor: c.surface }]}
            >
              <Text style={{ color: active ? c.text : c.textMuted, fontSize: 12.5, fontWeight: '600' }}>
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Key Metrics */}
      <View style={styles.metricsGrid}>
        <View style={[styles.metricTile, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.metricLabel, { color: c.textMuted }]}>Total Income</Text>
          <Text style={[styles.metricValue, { color: c.positiveText }]}>
            {formatIDR(income, { hidden: hideBalances })}
          </Text>
          <Text style={[styles.metricSub, { color: c.textSubtle }]}>Transfers excluded</Text>
        </View>
        <View style={[styles.metricTile, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.metricLabel, { color: c.textMuted }]}>Total Expenses</Text>
          <Text style={[styles.metricValue, { color: c.negativeText }]}>
            {formatIDR(expense, { hidden: hideBalances })}
          </Text>
          <Text style={[styles.metricSub, { color: c.textSubtle }]}>
            Avg {formatIDR(avgDaily, { hidden: hideBalances })}/day
          </Text>
        </View>
        <View style={[styles.metricTile, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.metricLabel, { color: c.textMuted }]}>Net Cash Flow</Text>
          <Text style={[styles.metricValue, { color: c.text }]}>
            {formatIDR(netCashFlow, { hidden: hideBalances })}
          </Text>
          <Text style={[styles.metricSub, { color: c.textSubtle }]}>Savings rate: {savingsRate}</Text>
        </View>
        <View style={[styles.metricTile, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={[styles.metricLabel, { color: c.textMuted }]}>Largest Expense</Text>
          <Text style={[styles.metricValue, { color: c.text }]}>
            {sortedCats[0]?.[0] ?? '—'}
          </Text>
          <Text style={[styles.metricSub, { color: c.textSubtle }]}>
            {sortedCats[0] ? formatIDR(sortedCats[0][1], { hidden: hideBalances }) : 'No expenses'}
          </Text>
        </View>
      </View>

      {/* Cash Flow Overview Bar Chart */}
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { color: c.text }]}>Cash Flow Overview</Text>
          <View style={[styles.badge, { backgroundColor: c.surfaceSubtle }]}>
            <Text style={{ color: c.textMuted, fontSize: 11, fontWeight: '700' }}>IDR</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: 14 }}>
          <Text style={{ fontSize: 12, color: c.positiveText, fontWeight: '600' }}>● Income</Text>
          <Text style={{ fontSize: 12, color: c.negativeText, fontWeight: '600' }}>● Expenses</Text>
        </View>
        <View style={styles.chartBars}>
          {chartData.map((d) => (
            <View key={d.label} style={styles.chartCol}>
              <View style={styles.chartPair}>
                <View style={[styles.chartBar, { height: `${d.inc}%`, backgroundColor: c.positive }]} />
                <View style={[styles.chartBar, { height: `${d.exp}%`, backgroundColor: c.negative }]} />
              </View>
              <Text style={{ fontSize: 11, color: c.textSubtle }}>{d.label}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Expense Breakdown */}
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { color: c.text }]}>Expense Breakdown</Text>
          <Text style={{ fontSize: 12, color: c.textMuted }}>{PERIOD_LABELS[period]}</Text>
        </View>
        {sortedCats.length === 0 ? (
          <Text style={{ color: c.textMuted, fontSize: 13 }}>No expenses recorded in this period.</Text>
        ) : (
          sortedCats.map(([cat, val]) => {
            const pct = expense > 0 ? Math.round((val / expense) * 100) : 0;
            return (
              <View key={cat} style={{ gap: 6 }}>
                <View style={styles.rowBetween}>
                  <Text style={{ color: c.text, fontWeight: '600', fontSize: 13.5 }}>
                    {getCategoryIcon(cat, 'EXPENSE')} {cat}
                  </Text>
                  <Text style={{ color: c.textMuted, fontSize: 13, fontVariant: ['tabular-nums'] }}>
                    {formatIDR(val, { hidden: hideBalances })} ({pct}%)
                  </Text>
                </View>
                <View style={[styles.progressTrack, { backgroundColor: c.surfaceSubtle }]}>
                  <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: c.primary }]} />
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* Budgets (PRD 5.5) */}
      <View>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: c.text }]}>Budgets</Text>
          <Pressable onPress={() => setBudgetModal(true)}>
            <Text style={[styles.sectionLink, { color: theme === 'dark' ? c.positiveText : c.primary }]}>
              + New Budget
            </Text>
          </Pressable>
        </View>

        <View style={{ gap: 10 }}>
          {budgets.map((b) => {
            const spent =
              b.category === 'Overall' ? monthTotalExpense : monthExpenseByCat[b.category] || 0;
            const pct = Math.round((spent / b.limit) * 100);
            const badgeBg = pct >= 100 ? c.negativeBg : pct >= 80 ? c.warningBg : c.positiveBg;
            const badgeText = pct >= 100 ? c.negativeText : pct >= 80 ? c.warningText : c.positiveText;
            const barColor = pct >= 100 ? c.negative : pct >= 80 ? c.warning : c.positive;

            return (
              <View key={b.id} style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.cardTitle, { color: c.text }]}>{b.category}</Text>
                  <View style={[styles.badge, { backgroundColor: badgeBg }]}>
                    <Text style={{ color: badgeText, fontSize: 11, fontWeight: '700' }}>
                      {pct >= 100 ? '100% Exceeded' : pct >= 80 ? '80% Warning' : 'Safe'}
                    </Text>
                  </View>
                </View>
                <View style={[styles.progressTrack, { backgroundColor: c.surfaceSubtle }]}>
                  <View style={[styles.progressFill, { width: `${Math.min(100, pct)}%`, backgroundColor: barColor }]} />
                </View>
                <View style={styles.rowBetween}>
                  <Text style={{ color: c.textMuted, fontSize: 12, fontVariant: ['tabular-nums'] }}>
                    {formatIDR(spent, { hidden: hideBalances })} spent
                  </Text>
                  <Text style={{ color: c.textMuted, fontSize: 12, fontVariant: ['tabular-nums'] }}>
                    Limit {formatIDR(b.limit, { hidden: hideBalances })} ({pct}%)
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* New Budget Modal */}
      <Modal visible={budgetModal} transparent animationType="slide" onRequestClose={() => setBudgetModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.surface }]}>
            <Text style={[styles.modalTitle, { color: c.text }]}>Create Monthly Budget</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {['Overall', 'Food', 'Transportation', 'Shopping', 'Entertainment', 'Education', 'Health', 'Bills'].map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => setBCategory(cat)}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: bCategory === cat ? c.primary : c.surfaceSubtle,
                      borderColor: bCategory === cat ? c.primary : c.border,
                    },
                  ]}
                >
                  <Text style={{ color: bCategory === cat ? '#FFF' : c.text, fontWeight: '600', fontSize: 12.5 }}>
                    {cat}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <TextInput
              value={bLimit}
              onChangeText={setBLimit}
              keyboardType="numeric"
              placeholder="Spending Limit (IDR)"
              placeholderTextColor={c.textSubtle}
              style={[styles.input, { borderColor: c.borderStrong, color: c.text }]}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable onPress={() => setBudgetModal(false)} style={[styles.btnOutline, { borderColor: c.borderStrong, flex: 1 }]}>
                <Text style={{ color: c.text, fontWeight: '600' }}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSaveBudget} style={[styles.btnPrimary, { backgroundColor: c.primary, flex: 1 }]}>
                <Text style={{ color: '#FFF', fontWeight: '700' }}>Save Budget</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 100, gap: 18 },
  segment: { flexDirection: 'row', padding: 4, borderRadius: 14, borderWidth: 1 },
  segBtn: { flex: 1, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metricTile: { width: '48.3%', borderRadius: 16, borderWidth: 1, padding: 14, gap: 4 },
  metricLabel: { fontSize: 11.5 },
  metricValue: { fontSize: 15.5, fontWeight: '800', fontVariant: ['tabular-nums'] },
  metricSub: { fontSize: 11 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 12 },
  cardTitle: { fontSize: 14.5, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  chartBars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 120, paddingTop: 12 },
  chartCol: { flex: 1, alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' },
  chartPair: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 90 },
  chartBar: { width: 11, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  progressTrack: { height: 8, borderRadius: 99, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 99 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 15.5, fontWeight: '700' },
  sectionLink: { fontSize: 13, fontWeight: '600' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 14 },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99, borderWidth: 1 },
  input: { height: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 14 },
  btnPrimary: { height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnOutline: { height: 46, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

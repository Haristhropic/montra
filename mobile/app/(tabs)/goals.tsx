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
import { formatIDR } from '../../src/utils/format';

export default function GoalsScreen() {
  const { theme, goals, hideBalances, addGoal, adjustGoal } = useAppStore();
  const c = getPalette(theme);

  const [goalModal, setGoalModal] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [targetDate, setTargetDate] = useState('');

  const totalAllocated = goals.reduce((s, g) => s + g.allocatedAmount, 0);

  const handleCreateGoal = async () => {
    const amount = parseInt(target, 10);
    if (!name.trim() || !amount || amount <= 0) return;
    await addGoal({
      name: name.trim(),
      targetAmount: amount,
      targetDate: targetDate.trim() || undefined,
    });
    setName('');
    setTarget('');
    setTargetDate('');
    setGoalModal(false);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={styles.container}
    >
      <View style={[styles.summaryCard, { backgroundColor: c.surfaceSubtle, borderColor: c.border }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 12, color: c.textMuted }}>Total Allocated to Goals</Text>
          <Text style={[styles.summaryAmount, { color: c.text }]}>
            {formatIDR(totalAllocated, { hidden: hideBalances })}
          </Text>
          <Text style={{ fontSize: 11, color: c.textSubtle, marginTop: 2 }}>
            Designated from existing wallet funds (no double counting)
          </Text>
        </View>
        <Pressable
          onPress={() => setGoalModal(true)}
          style={[styles.newBtn, { backgroundColor: c.primary }]}
        >
          <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 13 }}>+ New</Text>
        </Pressable>
      </View>

      <View style={{ gap: 12 }}>
        {goals.map((g) => {
          const pct = Math.min(100, Math.round((g.allocatedAmount / g.targetAmount) * 100));
          const isDone = g.allocatedAmount >= g.targetAmount || g.status === 'COMPLETED';
          return (
            <View
              key={g.id}
              style={[styles.goalCard, { backgroundColor: c.surface, borderColor: c.border }]}
            >
              <View style={styles.rowBetween}>
                <View>
                  <Text style={[styles.goalName, { color: c.text }]}>{g.name}</Text>
                  <Text style={{ fontSize: 12, color: c.textMuted, marginTop: 2 }}>
                    {g.targetDate ? `Target: ${g.targetDate.slice(0, 10)}` : 'No deadline'}
                  </Text>
                </View>
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: isDone ? c.positiveBg : c.surfaceSubtle },
                  ]}
                >
                  <Text
                    style={{
                      color: isDone ? c.positiveText : c.textMuted,
                      fontSize: 11,
                      fontWeight: '700',
                    }}
                  >
                    {isDone ? 'Completed' : 'Active'}
                  </Text>
                </View>
              </View>

              <View style={[styles.progressTrack, { backgroundColor: c.surfaceSubtle }]}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${pct}%`, backgroundColor: c.positive },
                  ]}
                />
              </View>

              <View style={styles.rowBetween}>
                <Text style={{ color: c.text, fontWeight: '700', fontSize: 13, fontVariant: ['tabular-nums'] }}>
                  {formatIDR(g.allocatedAmount, { hidden: hideBalances })} allocated
                </Text>
                <Text style={{ color: c.textMuted, fontSize: 12.5, fontVariant: ['tabular-nums'] }}>
                  {formatIDR(g.targetAmount, { hidden: hideBalances })} ({pct}%)
                </Text>
              </View>

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Pressable
                  onPress={() => adjustGoal(g.id, 'CONTRIBUTION', 250000)}
                  style={[styles.actionBtn, { backgroundColor: c.secondary }]}
                >
                  <Text style={{ color: theme === 'dark' ? c.text : c.primary, fontWeight: '700', fontSize: 13 }}>
                    + Rp 250k
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => adjustGoal(g.id, 'WITHDRAWAL', 100000)}
                  style={[styles.actionBtn, { borderWidth: 1, borderColor: c.borderStrong }]}
                >
                  <Text style={{ color: c.text, fontWeight: '600', fontSize: 13 }}>
                    - Withdraw
                  </Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>

      <Modal visible={goalModal} transparent animationType="slide" onRequestClose={() => setGoalModal(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: c.surface }]}>
            <Text style={[styles.modalTitle, { color: c.text }]}>Create Saving Goal</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Goal Name (e.g. Emergency Fund)"
              placeholderTextColor={c.textSubtle}
              style={[styles.input, { borderColor: c.borderStrong, color: c.text }]}
            />
            <TextInput
              value={target}
              onChangeText={setTarget}
              keyboardType="numeric"
              placeholder="Target Amount (IDR)"
              placeholderTextColor={c.textSubtle}
              style={[styles.input, { borderColor: c.borderStrong, color: c.text }]}
            />
            <TextInput
              value={targetDate}
              onChangeText={setTargetDate}
              placeholder="Target Date (Optional, YYYY-MM-DD)"
              placeholderTextColor={c.textSubtle}
              style={[styles.input, { borderColor: c.borderStrong, color: c.text }]}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable onPress={() => setGoalModal(false)} style={[styles.btnOutline, { borderColor: c.borderStrong, flex: 1 }]}>
                <Text style={{ color: c.text, fontWeight: '600' }}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleCreateGoal} style={[styles.btnPrimary, { backgroundColor: c.primary, flex: 1 }]}>
                <Text style={{ color: '#FFF', fontWeight: '700' }}>Create</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 100, gap: 16 },
  summaryCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18, borderWidth: 1 },
  summaryAmount: { fontSize: 21, fontWeight: '800', marginTop: 2, fontVariant: ['tabular-nums'] },
  newBtn: { paddingHorizontal: 14, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  goalCard: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goalName: { fontSize: 15.5, fontWeight: '700' },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: 99 },
  progressTrack: { height: 8, borderRadius: 99, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 99 },
  actionBtn: { flex: 1, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 14 },
  modalTitle: { fontSize: 18, fontWeight: '700' },
  input: { height: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 14 },
  btnPrimary: { height: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  btnOutline: { height: 46, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

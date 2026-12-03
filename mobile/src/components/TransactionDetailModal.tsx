import React from 'react';
import { Alert, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppStore } from '../store/useAppStore';
import { getPalette } from '../theme/tokens';
import { Transaction } from '../types/finance';
import { formatIDR, formatShortDate } from '../utils/format';

interface Props {
  transaction: Transaction | null;
  onClose: () => void;
}

export function TransactionDetailModal({ transaction, onClose }: Props) {
  const { theme, wallets, hideBalances, deleteTransaction } = useAppStore();
  const c = getPalette(theme);

  if (!transaction) return null;

  const w = wallets.find((x) => x.id === transaction.walletId);
  const dw = transaction.destWalletId
    ? wallets.find((x) => x.id === transaction.destWalletId)
    : null;

  const handleDelete = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Delete this transaction? Balances and budgets will recalculate.')) {
        deleteTransaction(transaction.id);
        onClose();
      }
      return;
    }
    Alert.alert(
      'Delete Transaction',
      'Delete this transaction? Balances and budgets will recalculate.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteTransaction(transaction.id);
            onClose();
          },
        },
      ],
    );
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { backgroundColor: c.surface }]} onPress={() => {}}>
          <View style={[styles.handle, { backgroundColor: c.borderStrong }]} />
          <View style={styles.header}>
            <Text style={[styles.title, { color: c.text }]}>Transaction Details</Text>
            <Pressable
              onPress={onClose}
              style={[styles.closeBtn, { backgroundColor: c.surfaceSubtle, borderColor: c.border }]}
              accessibilityLabel="Close"
            >
              <Text style={{ color: c.text, fontWeight: '700' }}>✕</Text>
            </Pressable>
          </View>

          <View style={[styles.hero, { backgroundColor: c.surfaceSubtle, borderColor: c.border }]}>
            <Text style={[styles.typeLabel, { color: c.textMuted }]}>{transaction.type}</Text>
            <Text style={[styles.amount, { color: c.text }]}>
              {formatIDR(transaction.amount, {
                hidden: hideBalances,
                withSign: true,
                type: transaction.type,
              })}
            </Text>
            <Text style={{ fontSize: 13, color: c.textMuted }}>
              {transaction.description || transaction.category}
            </Text>
          </View>

          <View style={[styles.group, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={[styles.row, { borderBottomColor: c.border }]}>
              <Text style={{ color: c.textMuted }}>Wallet</Text>
              <Text style={{ color: c.text, fontWeight: '700' }}>
                {w?.name || 'Wallet'}
                {dw ? ` → ${dw.name}` : ''}
              </Text>
            </View>
            <View style={[styles.row, { borderBottomColor: c.border }]}>
              <Text style={{ color: c.textMuted }}>Category</Text>
              <Text style={{ color: c.text, fontWeight: '700' }}>{transaction.category}</Text>
            </View>
            <View style={[styles.row, !transaction.notes && { borderBottomWidth: 0 }, { borderBottomColor: c.border }]}>
              <Text style={{ color: c.textMuted }}>Date</Text>
              <Text style={{ color: c.text, fontWeight: '700', fontVariant: ['tabular-nums'] }}>
                {formatShortDate(transaction.occurredAt)}
              </Text>
            </View>
            {transaction.notes ? (
              <View style={[styles.row, { borderBottomWidth: 0 }]}>
                <Text style={{ color: c.textMuted }}>Notes</Text>
                <Text style={{ color: c.text, maxWidth: '65%', textAlign: 'right' }}>
                  {transaction.notes}
                </Text>
              </View>
            ) : null}
          </View>

          <Pressable
            onPress={handleDelete}
            style={[styles.deleteBtn, { backgroundColor: c.negativeBg, borderColor: c.negative }]}
          >
            <Text style={{ color: c.negativeText, fontWeight: '700', fontSize: 14 }}>
              Delete Transaction
            </Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(17, 22, 20, 0.48)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 28, gap: 14 },
  handle: { width: 38, height: 4, borderRadius: 4, alignSelf: 'center', marginBottom: 2 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 17, fontWeight: '700' },
  closeBtn: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  hero: { borderRadius: 16, borderWidth: 1, padding: 16, alignItems: 'center', gap: 4 },
  typeLabel: { fontSize: 11.5, fontWeight: '600', letterSpacing: 0.8 },
  amount: { fontSize: 26, fontWeight: '800', fontVariant: ['tabular-nums'] },
  group: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 13, borderBottomWidth: 1 },
  deleteBtn: { height: 46, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

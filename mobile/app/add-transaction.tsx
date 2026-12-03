import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAppStore } from '../src/store/useAppStore';
import { getPalette } from '../src/theme/tokens';
import { DEFAULT_CATEGORIES, TransactionType } from '../src/types/finance';

export default function AddTransactionModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: TransactionType }>();
  const { theme, wallets, addTransaction } = useAppStore();
  const c = getPalette(theme);

  const activeWallets = wallets.filter((w) => !w.isArchived);
  const [type, setType] = useState<TransactionType>(params.type || 'EXPENSE');
  const [amountText, setAmountText] = useState('');
  const [walletId, setWalletId] = useState(activeWallets[0]?.id || '');
  const [destWalletId, setDestWalletId] = useState(activeWallets[1]?.id || activeWallets[0]?.id || '');
  const [category, setCategory] = useState<string>('Food');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const categoryList = type === 'INCOME' ? DEFAULT_CATEGORIES.INCOME : DEFAULT_CATEGORIES.EXPENSE;

  const handleTypeChange = (next: TransactionType) => {
    setType(next);
    setError(null);
    if (next === 'INCOME') setCategory('Salary');
    if (next === 'EXPENSE') setCategory('Food');
  };

  const handleSave = async () => {
    setError(null);
    const amount = parseInt(amountText.replace(/\D/g, ''), 10);
    if (!amount || amount <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }
    if (!walletId) {
      setError('Please select a wallet.');
      return;
    }
    if (type === 'TRANSFER' && walletId === destWalletId) {
      setError('Source and destination wallets must be different.');
      return;
    }

    await addTransaction({
      type,
      amount,
      walletId,
      destWalletId: type === 'TRANSFER' ? destWalletId : undefined,
      category: type === 'TRANSFER' ? 'Transfer' : category,
      occurredAt: new Date().toISOString(),
      description: description.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    router.back();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {/* Type Switcher */}
      <View style={[styles.segment, { backgroundColor: c.surfaceSubtle, borderColor: c.border }]}>
        {(['EXPENSE', 'INCOME', 'TRANSFER'] as TransactionType[]).map((t) => {
          const active = type === t;
          return (
            <Pressable
              key={t}
              onPress={() => handleTypeChange(t)}
              style={[styles.segBtn, active && { backgroundColor: c.surface }]}
            >
              <Text style={{ color: active ? c.text : c.textMuted, fontWeight: '700', fontSize: 13 }}>
                {t.charAt(0) + t.slice(1).toLowerCase()}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Amount Input */}
      <View style={[styles.amountBox, { backgroundColor: c.surface, borderColor: c.borderStrong }]}>
        <Text style={[styles.amountPrefix, { color: c.textMuted }]}>Rp</Text>
        <TextInput
          value={amountText}
          onChangeText={setAmountText}
          placeholder="0"
          placeholderTextColor={c.textSubtle}
          keyboardType="numeric"
          autoFocus
          style={[styles.amountInput, { color: c.text }]}
        />
      </View>

      {/* Source Wallet */}
      <View style={{ gap: 8 }}>
        <Text style={[styles.label, { color: c.textMuted }]}>
          {type === 'TRANSFER' ? 'Source Wallet' : 'Wallet'}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {activeWallets.map((w) => {
            const selected = walletId === w.id;
            return (
              <Pressable
                key={w.id}
                onPress={() => setWalletId(w.id)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: selected ? c.primary : c.surface,
                    borderColor: selected ? c.primary : c.border,
                  },
                ]}
              >
                <Text style={{ color: selected ? '#FFF' : c.text, fontWeight: '600', fontSize: 13 }}>
                  {w.icon} {w.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Destination Wallet (Transfer only) */}
      {type === 'TRANSFER' && (
        <View style={{ gap: 8 }}>
          <Text style={[styles.label, { color: c.textMuted }]}>Destination Wallet</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {activeWallets.map((w) => {
              const selected = destWalletId === w.id;
              return (
                <Pressable
                  key={w.id}
                  onPress={() => setDestWalletId(w.id)}
                  style={[
                    styles.pill,
                    {
                      backgroundColor: selected ? c.primary : c.surface,
                      borderColor: selected ? c.primary : c.border,
                    },
                  ]}
                >
                  <Text style={{ color: selected ? '#FFF' : c.text, fontWeight: '600', fontSize: 13 }}>
                    {w.icon} {w.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Category Grid */}
      {type !== 'TRANSFER' && (
        <View style={{ gap: 8 }}>
          <Text style={[styles.label, { color: c.textMuted }]}>Category</Text>
          <View style={styles.catGrid}>
            {categoryList.map((cat) => {
              const selected = category === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setCategory(cat.id)}
                  style={[
                    styles.catTile,
                    {
                      backgroundColor: selected ? c.secondary : c.surface,
                      borderColor: selected ? c.primary : c.border,
                    },
                  ]}
                >
                  <Text style={{ fontSize: 18 }}>{cat.icon}</Text>
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: selected ? '700' : '500',
                      color: selected ? (theme === 'dark' ? c.positiveText : c.primary) : c.textMuted,
                    }}
                  >
                    {cat.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {/* Description & Notes */}
      <View style={{ gap: 10 }}>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Short description (e.g. Lunch, Salary)"
          placeholderTextColor={c.textSubtle}
          style={[styles.input, { backgroundColor: c.surface, borderColor: c.borderStrong, color: c.text }]}
        />
        <TextInput
          value={notes}
          onChangeText={setNotes}
          placeholder="Notes (optional)"
          placeholderTextColor={c.textSubtle}
          multiline
          style={[styles.textarea, { backgroundColor: c.surface, borderColor: c.borderStrong, color: c.text }]}
        />
      </View>

      {error ? (
        <Text style={{ color: c.negativeText, fontSize: 13, fontWeight: '600' }}>{error}</Text>
      ) : null}

      <Pressable onPress={handleSave} style={[styles.saveBtn, { backgroundColor: c.primary }]}>
        <Text style={{ color: '#FFF', fontSize: 15.5, fontWeight: '700' }}>Save Transaction</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 18, paddingBottom: 40 },
  segment: { flexDirection: 'row', padding: 4, borderRadius: 14, borderWidth: 1 },
  segBtn: { flex: 1, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  amountBox: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, height: 64, borderRadius: 16, borderWidth: 1 },
  amountPrefix: { fontSize: 22, fontWeight: '700' },
  amountInput: { flex: 1, fontSize: 28, fontWeight: '800', fontVariant: ['tabular-nums'] },
  label: { fontSize: 12.5, fontWeight: '600' },
  pill: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  catTile: { width: '23%', paddingVertical: 12, borderRadius: 12, borderWidth: 1, alignItems: 'center', gap: 4 },
  input: { height: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, fontSize: 14 },
  textarea: { height: 78, borderWidth: 1, borderRadius: 12, padding: 14, fontSize: 14, textAlignVertical: 'top' },
  saveBtn: { height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
});

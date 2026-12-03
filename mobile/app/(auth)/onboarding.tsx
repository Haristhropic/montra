import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '../../src/store/useAppStore';
import { getPalette } from '../../src/theme/tokens';
import { WalletType } from '../../src/types/finance';

export default function OnboardingScreen() {
  const {
    theme,
    wallets,
    loginWithEmail,
    registerWithEmail,
    loginDemoOffline,
    addWallet,
  } = useAppStore();
  const c = getPalette(theme);

  const [step, setStep] = useState<1 | 2>(1);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('Alya Rahmawati');
  const [email, setEmail] = useState('alya.rahma@gmail.com');
  const [password, setPassword] = useState('password123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 2: First Wallet Setup (PRD 6.1)
  const [walletName, setWalletName] = useState('Cash Wallet');
  const [walletType, setWalletType] = useState<WalletType>('CASH');
  const [openingBalance, setOpeningBalance] = useState('500000');

  const handleSubmitAuth = async () => {
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
      } else {
        await registerWithEmail(name, email, password);
      }
    } catch (err: any) {
      setError(err?.message || 'Backend unreachable — you can use Offline Demo below.');
    } finally {
      setLoading(false);
    }
  };

  const handleFinishSetup = async () => {
    const trimmed = walletName.trim();
    const bal = parseInt(openingBalance, 10) || 0;
    if (
      trimmed &&
      !wallets.some((w) => w.name.toLowerCase() === trimmed.toLowerCase())
    ) {
      await addWallet({ name: trimmed, type: walletType, openingBalance: bal });
    }
    await loginDemoOffline(name, email);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: c.bg }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.topRow}>
            <View style={[styles.logo, { backgroundColor: c.primary }]}>
              <Text style={styles.logoText}>M</Text>
            </View>
            <Pressable
              onPress={() => loginDemoOffline(name, email)}
              style={[styles.skipBtn, { backgroundColor: c.surfaceSubtle, borderColor: c.border }]}
            >
              <Text style={{ color: c.textMuted, fontSize: 12, fontWeight: '600' }}>
                Skip to App ✕
              </Text>
            </Pressable>
          </View>

          {step === 1 ? (
            <>
              <View style={[styles.badge, { backgroundColor: c.positiveBg }]}>
                <Text style={[styles.badgeText, { color: c.positiveText }]}>
                  Offline-First Personal Finance
                </Text>
              </View>

              <Text style={[styles.headline, { color: c.text }]}>
                Take control of your money. Understand where it goes.
              </Text>
              <Text style={[styles.subtext, { color: c.textMuted }]}>
                Track cash, bank accounts, and e-wallets in one calm, accurate place—even without an internet connection.
              </Text>

              <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
                <Pressable
                  onPress={() => setStep(2)}
                  style={[styles.outlineBtn, { borderColor: c.borderStrong }]}
                >
                  <Text style={[styles.outlineBtnText, { color: c.text }]}>
                    Continue with Google
                  </Text>
                </Pressable>

                <Text style={{ textAlign: 'center', fontSize: 12, color: c.textSubtle }}>
                  or with email
                </Text>

                <View style={[styles.segment, { backgroundColor: c.surfaceSubtle }]}>
                  <Pressable
                    onPress={() => setMode('login')}
                    style={[styles.segBtn, mode === 'login' && { backgroundColor: c.surface }]}
                  >
                    <Text style={[styles.segText, { color: mode === 'login' ? c.text : c.textMuted }]}>
                      Sign In
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setMode('register')}
                    style={[styles.segBtn, mode === 'register' && { backgroundColor: c.surface }]}
                  >
                    <Text style={[styles.segText, { color: mode === 'register' ? c.text : c.textMuted }]}>
                      Create Account
                    </Text>
                  </Pressable>
                </View>

                {mode === 'register' && (
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Full Name"
                    placeholderTextColor={c.textSubtle}
                    style={[styles.input, { borderColor: c.borderStrong, color: c.text }]}
                  />
                )}

                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email address"
                  placeholderTextColor={c.textSubtle}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={[styles.input, { borderColor: c.borderStrong, color: c.text }]}
                />

                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password (min 6 chars)"
                  placeholderTextColor={c.textSubtle}
                  secureTextEntry
                  style={[styles.input, { borderColor: c.borderStrong, color: c.text }]}
                />

                {error ? (
                  <Text style={[styles.errorText, { color: c.negativeText }]}>{error}</Text>
                ) : null}

                <Pressable
                  onPress={handleSubmitAuth}
                  disabled={loading}
                  style={[styles.primaryBtn, { backgroundColor: c.primary }]}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>
                      {mode === 'login' ? 'Continue with Email' : 'Register & Sync'}
                    </Text>
                  )}
                </Pressable>

                <Pressable
                  onPress={() => setStep(2)}
                  style={[styles.outlineBtn, { borderColor: c.borderStrong }]}
                >
                  <Text style={[styles.outlineBtnText, { color: c.text }]}>
                    Continue Offline (Setup Wallet)
                  </Text>
                </Pressable>
              </View>
            </>
          ) : (
            <>
              <View style={[styles.badge, { backgroundColor: c.surfaceSubtle }]}>
                <Text style={[styles.badgeText, { color: c.textMuted }]}>Step 2 of 2</Text>
              </View>

              <Text style={[styles.headline, { color: c.text }]}>
                Set up your first wallet
              </Text>
              <Text style={[styles.subtext, { color: c.textMuted }]}>
                At least one wallet is required. You can start with an opening balance of Rp 0.
              </Text>

              <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
                <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Wallet Name</Text>
                <TextInput
                  value={walletName}
                  onChangeText={setWalletName}
                  placeholder="Cash Wallet"
                  placeholderTextColor={c.textSubtle}
                  style={[styles.input, { borderColor: c.borderStrong, color: c.text }]}
                />

                <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Type</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {(['CASH', 'BANK', 'EWALLET'] as WalletType[]).map((t) => (
                    <Pressable
                      key={t}
                      onPress={() => setWalletType(t)}
                      style={[
                        styles.typeChip,
                        {
                          backgroundColor: walletType === t ? c.primary : c.surfaceSubtle,
                          borderColor: walletType === t ? c.primary : c.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: walletType === t ? '#FFF' : c.text,
                          fontWeight: '600',
                          fontSize: 12,
                        }}
                      >
                        {t}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Opening Balance (IDR)</Text>
                <TextInput
                  value={openingBalance}
                  onChangeText={setOpeningBalance}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={c.textSubtle}
                  style={[styles.input, { borderColor: c.borderStrong, color: c.text }]}
                />

                <Pressable
                  onPress={handleFinishSetup}
                  style={[styles.primaryBtn, { backgroundColor: c.primary, marginTop: 6 }]}
                >
                  <Text style={styles.primaryBtnText}>Enter Montra Dashboard</Text>
                </Pressable>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: 24, gap: 16, flexGrow: 1, justifyContent: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logo: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { color: '#FFF', fontSize: 24, fontWeight: '800' },
  skipBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, borderWidth: 1 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: { fontSize: 12, fontWeight: '600' },
  headline: { fontSize: 26, fontWeight: '800', lineHeight: 33 },
  subtext: { fontSize: 14.5, lineHeight: 21 },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
    marginTop: 4,
  },
  segment: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 12,
  },
  segBtn: {
    flex: 1,
    height: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segText: { fontSize: 13, fontWeight: '600' },
  fieldLabel: { fontSize: 12.5, fontWeight: '600' },
  typeChip: { flex: 1, height: 38, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  input: {
    height: 46,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  errorText: { fontSize: 12.5, fontWeight: '500' },
  primaryBtn: {
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  outlineBtn: {
    height: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineBtnText: { fontSize: 14, fontWeight: '600' },
});

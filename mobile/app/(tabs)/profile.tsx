import React from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { API_BASE_URL } from '../../src/api/client';
import { useAppStore } from '../../src/store/useAppStore';
import { getPalette } from '../../src/theme/tokens';

export default function ProfileScreen() {
  const {
    theme,
    user,
    accessToken,
    isOffline,
    outbox,
    lastSyncedAt,
    syncError,
    biometricLock,
    budgetAlerts,
    transactions,
    toggleTheme,
    toggleOffline,
    toggleBiometricLock,
    toggleBudgetAlerts,
    syncNow,
    logout,
  } = useAppStore();
  const c = getPalette(theme);

  const initials = (user?.name || 'AR')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleExportCsv = async () => {
    const header = 'id,type,amount_idr,walletId,category,occurredAt,description\n';
    const rows = transactions
      .filter((t) => !t.deletedAt)
      .map(
        (t) =>
          `${t.id},${t.type},${t.amount},${t.walletId},${t.category},${t.occurredAt},"${(t.description || '').replace(/"/g, '""')}"`,
      )
      .join('\n');
    const csv = header + rows;

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'montra-transactions.csv';
      a.click();
      URL.revokeObjectURL(url);
      return;
    }

    await Share.share({
      title: 'montra-transactions.csv',
      message: csv,
    });
  };

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Log out of Montra? Local credentials will be cleared.')) {
        logout();
      }
      return;
    }
    Alert.alert('Log Out', 'Local credentials will be cleared. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: () => logout() },
    ]);
  };

  const handleDeleteAccount = () => {
    if (Platform.OS === 'web') {
      if (
        window.confirm(
          'Delete your Montra account and all financial records? This action cannot be undone.',
        )
      ) {
        logout();
      }
      return;
    }
    Alert.alert(
      'Delete Account',
      'Delete your Montra account and all financial records? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete Account', style: 'destructive', onPress: () => logout() },
      ],
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={styles.container}
    >
      {/* User Card */}
      <View style={[styles.heroCard, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={[styles.avatar, { backgroundColor: c.primary }]}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: c.text }]}>{user?.name || 'Alya Rahmawati'}</Text>
          <Text style={{ fontSize: 13, color: c.textMuted }}>{user?.email || 'alya.rahma@gmail.com'}</Text>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
            <View style={[styles.badge, { backgroundColor: accessToken ? c.positiveBg : c.warningBg }]}>
              <Text style={{ color: accessToken ? c.positiveText : c.warningText, fontSize: 11, fontWeight: '700' }}>
                {accessToken ? 'Cloud Connected' : 'Local Demo'}
              </Text>
            </View>
            <View style={[styles.badge, { backgroundColor: c.surfaceSubtle }]}>
              <Text style={{ color: c.textMuted, fontSize: 11, fontWeight: '700' }}>IDR</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Preferences */}
      <View>
        <Text style={[styles.sectionTitle, { color: c.text }]}>Preferences</Text>
        <View style={[styles.group, { backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={[styles.row, { borderBottomColor: c.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: c.text }]}>Dark Theme</Text>
              <Text style={{ fontSize: 12, color: c.textMuted }}>Semantic light &amp; dark surface tokens</Text>
            </View>
            <Switch value={theme === 'dark'} onValueChange={toggleTheme} trackColor={{ true: c.primary }} />
          </View>

          <View style={[styles.row, { borderBottomColor: c.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: c.text }]}>Biometric App Lock</Text>
              <Text style={{ fontSize: 12, color: c.textMuted }}>Require Face ID / Fingerprint on launch</Text>
            </View>
            <Switch value={biometricLock} onValueChange={toggleBiometricLock} trackColor={{ true: c.primary }} />
          </View>

          <View style={[styles.row, { borderBottomColor: c.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: c.text }]}>Budget Warning Alerts</Text>
              <Text style={{ fontSize: 12, color: c.textMuted }}>Notify at 80% and 100% of limit</Text>
            </View>
            <Switch value={budgetAlerts} onValueChange={toggleBudgetAlerts} trackColor={{ true: c.primary }} />
          </View>

          <View style={[styles.row, { borderBottomColor: c.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: c.text }]}>Offline Mode</Text>
              <Text style={{ fontSize: 12, color: c.textMuted }}>Queue writes in local SQLite outbox</Text>
            </View>
            <Switch value={isOffline} onValueChange={toggleOffline} trackColor={{ true: c.warning }} />
          </View>

          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <View>
              <Text style={[styles.rowLabel, { color: c.text }]}>Preferred Currency</Text>
              <Text style={{ fontSize: 12, color: c.textMuted }}>Primary reporting currency</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: c.surfaceSubtle }]}>
              <Text style={{ color: c.textMuted, fontSize: 12, fontWeight: '700' }}>IDR (Rp)</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Sync & Data */}
      <View>
        <Text style={[styles.sectionTitle, { color: c.text }]}>Sync &amp; Data</Text>
        <View style={[styles.group, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Pressable
            onPress={() => syncNow()}
            style={[styles.row, { borderBottomColor: c.border }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: c.text }]}>Backup &amp; Synchronization</Text>
              <Text style={{ fontSize: 12, color: c.textMuted }}>
                {outbox.length} queued · {lastSyncedAt ? `Last: ${lastSyncedAt.slice(11, 19)} UTC` : 'All local SQLite records ready'}
              </Text>
              {syncError ? (
                <Text style={{ fontSize: 11.5, color: c.negativeText, marginTop: 2 }}>{syncError}</Text>
              ) : null}
            </View>
            <View style={[styles.badge, { backgroundColor: c.positiveBg }]}>
              <Text style={{ color: c.positiveText, fontSize: 12, fontWeight: '700' }}>Sync Now</Text>
            </View>
          </Pressable>

          <Pressable
            onPress={handleExportCsv}
            style={[styles.row, { borderBottomColor: c.border }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: c.text }]}>Export Financial Data</Text>
              <Text style={{ fontSize: 12, color: c.textMuted }}>Download or share CSV ledger</Text>
            </View>
            <Text style={{ color: c.textMuted, fontSize: 13, fontWeight: '600' }}>CSV →</Text>
          </Pressable>

          <View style={[styles.row, { borderBottomWidth: 0 }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowLabel, { color: c.text }]}>API Endpoint</Text>
              <Text style={{ fontSize: 12, color: c.textMuted }}>{API_BASE_URL}</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={{ gap: 10 }}>
        <Pressable
          onPress={handleLogout}
          style={[styles.actionBtn, { borderColor: c.borderStrong, backgroundColor: c.surface }]}
        >
          <Text style={{ color: c.text, fontWeight: '700', fontSize: 14.5 }}>Log Out</Text>
        </Pressable>
        <Pressable
          onPress={handleDeleteAccount}
          style={[styles.actionBtn, { borderColor: c.negative, backgroundColor: c.negativeBg }]}
        >
          <Text style={{ color: c.negativeText, fontWeight: '700', fontSize: 14.5 }}>Delete Account</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 100, gap: 18 },
  heroCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 18, borderWidth: 1 },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  name: { fontSize: 16.5, fontWeight: '700' },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 8 },
  group: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 15, borderBottomWidth: 1, gap: 12 },
  rowLabel: { fontSize: 14.5, fontWeight: '600' },
  actionBtn: { height: 48, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppStore } from '../store/useAppStore';
import { getPalette } from '../theme/tokens';

export function SyncBadge() {
  const { theme, isOffline, isSyncing, outbox, syncNow } = useAppStore();
  const c = getPalette(theme);

  const label = isSyncing
    ? 'Syncing...'
    : isOffline
      ? outbox.length > 0
        ? `Offline (${outbox.length})`
        : 'Offline'
      : outbox.length > 0
        ? `${outbox.length} queued`
        : 'Synced';

  const dotColor = isOffline ? c.warning : isSyncing ? c.primary : c.positive;

  return (
    <Pressable
      onPress={() => syncNow()}
      accessibilityLabel="Synchronization status"
      style={[
        styles.pill,
        {
          backgroundColor: isOffline ? c.warningBg : c.surface,
          borderColor: isOffline ? c.warning : c.border,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: dotColor }]} />
      <Text style={[styles.text, { color: isOffline ? c.warningText : c.textMuted }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 99,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});

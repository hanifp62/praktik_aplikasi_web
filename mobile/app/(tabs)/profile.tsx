import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getApiBaseUrl, useAuth } from '../../src/api/client';
import { MemountLogo } from '../../src/components/MemountLogo';
import { useTheme } from '../../src/theme/tokens';

export default function ProfileScreen() {
  const { palette, mode, toggleMode } = useTheme();
  const { user, devices, api, refreshMe, signOut, signOutAll } = useAuth();
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSyncNow = async () => {
    setBusy(true);
    setSyncMessage(null);
    try {
      await api.syncDevice();
      await refreshMe();
      setSyncMessage('Sinkronisasi perangkat berhasil tercatat ke akun Web.');
    } catch {
      setSyncMessage('Gagal menyinkronkan perangkat.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.canvas }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.heading, { color: palette.textPrimary }]}>Profil & Pengaturan</Text>

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
          <View style={styles.identityRow}>
            <MemountLogo size={46} badge />
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: palette.textPrimary }]}>{user?.name ?? '-'}</Text>
              <Text style={[styles.meta, { color: palette.textSecondary }]}>{user?.email ?? '-'}</Text>
              <Text style={[styles.meta, { color: palette.brandInk, fontWeight: '700', marginTop: 2 }]}>
                {user?.experience_level ?? 'Pendaki'} · {user?.preferred_trip_type ?? 'Camping'}
              </Text>
            </View>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>Mode Gelap AAA 7:1</Text>
              <Text style={[styles.meta, { color: palette.textSecondary }]}>
                Kontras tinggi hemat daya OLED untuk navigasi malam di gunung.
              </Text>
            </View>
            <Switch
              value={mode === 'dark'}
              onValueChange={toggleMode}
              trackColor={{ false: palette.borderSubtle, true: palette.brand700 }}
              thumbColor={mode === 'dark' ? palette.onBrand : '#FFFFFF'}
            />
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
          <Text style={[styles.kicker, { color: palette.textMuted }]}>PERANGKAT TERSINKRON</Text>
          {syncMessage ? (
            <Text style={[styles.meta, { color: palette.brandInk, fontWeight: '700' }]}>{syncMessage}</Text>
          ) : null}
          {devices.map((device) => (
            <View key={device.id} style={[styles.deviceRow, { borderBottomColor: palette.borderSubtle }]}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                {device.device_name} ({device.platform})
              </Text>
              <Text style={[styles.meta, { color: palette.textSecondary }]}>
                Paket luring: {device.offline_packs.length > 0 ? device.offline_packs.join(', ') : 'Belum ada'}
              </Text>
            </View>
          ))}
          <Pressable
            onPress={handleSyncNow}
            disabled={busy}
            style={[styles.primaryBtn, { backgroundColor: palette.brand700, opacity: busy ? 0.65 : 1 }]}
          >
            <Text style={[styles.primaryBtnText, { color: palette.onBrand }]}>
              {busy ? 'Menyinkronkan...' : 'Sinkronkan ke Web Sekarang'}
            </Text>
          </Pressable>
          <Text style={[styles.meta, { color: palette.textMuted }]}>Endpoint API: {getApiBaseUrl()}</Text>
        </View>

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
          <Pressable
            onPress={() => void signOut()}
            style={[styles.secondaryBtn, { borderColor: palette.controlBorder }]}
          >
            <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>Keluar Perangkat Ini</Text>
          </Pressable>
          <Pressable
            onPress={() => void signOutAll()}
            style={[styles.dangerBtn, { backgroundColor: palette.danger700 }]}
          >
            <Text style={styles.dangerBtnText}>Keluar dari Semua Perangkat</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, gap: 16, paddingBottom: 36 },
  heading: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  card: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 12 },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  name: { fontSize: 18, fontWeight: '800' },
  meta: { fontSize: 13, lineHeight: 19 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowTitle: { fontSize: 15, fontWeight: '700' },
  kicker: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  deviceRow: { paddingVertical: 8, borderBottomWidth: 1, gap: 2 },
  primaryBtn: {
    minHeight: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700' },
  secondaryBtn: {
    minHeight: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '700' },
  dangerBtn: {
    minHeight: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});

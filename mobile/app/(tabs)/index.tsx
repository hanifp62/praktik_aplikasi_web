import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/api/client';
import type { MobileDashboardResponse, MobileTrip } from '../../src/api/types';
import { MemountLogo } from '../../src/components/MemountLogo';
import { useTheme } from '../../src/theme/tokens';

export default function BerandaScreen() {
  const { palette } = useTheme();
  const { api, user } = useAuth();
  const router = useRouter();

  const [data, setData] = useState<MobileDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.dashboard();
      setData(res);
    } catch {
      setFeedback('Gagal memuat beranda dari server.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleToggleItem = async (tripId: number, itemId: number) => {
    setBusyId(itemId);
    try {
      await api.togglePreparationItem(tripId, itemId);
      await load();
    } catch {
      setFeedback('Gagal memperbarui daftar persiapan.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDownloadPack = async (trip: MobileTrip) => {
    setBusyId(trip.id);
    setFeedback(null);
    try {
      await api.offlinePack(trip.id);
      setFeedback(`Paket luring ${trip.trail.name} tersimpan dan tersinkron ke akun Web.`);
    } catch {
      setFeedback('Gagal mengunduh paket luring.');
    } finally {
      setBusyId(null);
    }
  };

  const nextTrip = data?.upcoming_trips[0] ?? null;
  const criticalItems = nextTrip?.preparation.items.filter((i) => i.is_critical) ?? [];

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.canvas }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
            tintColor={palette.brand700}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <MemountLogo size={38} badge />
            <View>
              <Text style={[styles.greeting, { color: palette.textMuted }]}>Memount Mobile</Text>
              <Text style={[styles.name, { color: palette.textPrimary }]}>
                Halo, {user?.name ?? 'Pendaki'}
              </Text>
            </View>
          </View>
          <View style={[styles.badge, { backgroundColor: palette.brand100 }]}>
            <Text style={[styles.badgeText, { color: palette.brand900 }]}>
              {user?.stats.completed_hikes ?? 0} pendakian
            </Text>
          </View>
        </View>

        {feedback ? (
          <View style={[styles.banner, { backgroundColor: palette.brand50, borderColor: palette.brand600 }]}>
            <Text style={[styles.bannerText, { color: palette.brand900 }]}>{feedback}</Text>
          </View>
        ) : null}

        {data?.active_hike ? (
          <Pressable
            onPress={() => router.push('/(tabs)/hike')}
            style={[styles.activeCard, { backgroundColor: palette.surfaceForest }]}
          >
            <Text style={[styles.activeLabel, { color: palette.gold }]}>GPS SEDANG MEREKAM</Text>
            <Text style={[styles.activeTitle, { color: palette.textForest }]}>{data.active_hike.jalur}</Text>
            <Text style={[styles.activeSub, { color: palette.textForestMuted }]}>
              Pos berikutnya: {data.active_hike.posBerikutnya ?? 'Lanjutkan ke jalur'}
            </Text>
          </Pressable>
        ) : null}

        {loading ? (
          <ActivityIndicator size="large" color={palette.brand700} style={{ marginTop: 32 }} />
        ) : nextTrip ? (
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
            <Text style={[styles.sectionKicker, { color: palette.brandInk }]}>PERJALANAN BERIKUTNYA</Text>
            <Text style={[styles.tripTitle, { color: palette.textPrimary }]}>{nextTrip.trail.name}</Text>
            <Text style={[styles.tripMeta, { color: palette.textSecondary }]}>
              {nextTrip.trail.mountain} · {nextTrip.trip_type} · {nextTrip.planned_date ?? 'Terjadwal'}
            </Text>
            <Text style={[styles.tripMeta, { color: palette.textSecondary }]}>
              {nextTrip.trail.distance_km ?? '-'} km · +{nextTrip.trail.elevation_gain_m ?? '-'} m ·{' '}
              {nextTrip.trail.duration_label}
            </Text>

            <View style={[styles.progressBox, { backgroundColor: palette.surfaceSunken }]}>
              <Text style={[styles.progressLabel, { color: palette.textPrimary }]}>
                Daftar persiapan kritis: {nextTrip.preparation.critical_confirmed}/
                {nextTrip.preparation.critical_total} dikonfirmasi
              </Text>
              {criticalItems.slice(0, 6).map((item) => {
                const checked = item.status === 'CONFIRMED';
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => handleToggleItem(nextTrip.id, item.id)}
                    disabled={busyId === item.id}
                    style={[styles.checkRow, { borderBottomColor: palette.borderSubtle }]}
                  >
                    <View
                      style={[
                        styles.checkbox,
                        {
                          backgroundColor: checked ? palette.brand700 : 'transparent',
                          borderColor: checked ? palette.brand700 : palette.controlBorder,
                        },
                      ]}
                    >
                      <Text style={{ color: palette.onBrand, fontWeight: '800', fontSize: 12 }}>
                        {checked ? 'V' : ''}
                      </Text>
                    </View>
                    <Text style={[styles.checkText, { color: palette.textPrimary }]}>{item.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.btnRow}>
              <Pressable
                onPress={() => handleDownloadPack(nextTrip)}
                disabled={busyId === nextTrip.id}
                style={[styles.secondaryBtn, { borderColor: palette.controlBorder, backgroundColor: palette.canvas }]}
              >
                <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>
                  Unduh Paket Luring
                </Text>
              </Pressable>
              <Pressable
                onPress={() => router.push('/(tabs)/hike')}
                style={[styles.primaryBtn, { backgroundColor: palette.brand700 }]}
              >
                <Text style={[styles.primaryBtnText, { color: palette.onBrand }]}>Mulai Live GPS</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
            <Text style={[styles.tripTitle, { color: palette.textPrimary }]}>Belum ada perjalanan direncanakan</Text>
            <Text style={[styles.tripMeta, { color: palette.textSecondary }]}>
              Pilih jalur gunung di tab Jelajah untuk membuat trip dan merekam GPS lapangan.
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/explore')}
              style={[styles.primaryBtn, { backgroundColor: palette.brand700, marginTop: 8 }]}
            >
              <Text style={[styles.primaryBtnText, { color: palette.onBrand }]}>Buka Jelajah & Peta</Text>
            </Pressable>
          </View>
        )}

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
          <Text style={[styles.sectionKicker, { color: palette.textMuted }]}>AKTIVITAS TERAKHIR (SINKRON WEB)</Text>
          {(data?.recent_hikes ?? []).length === 0 ? (
            <Text style={[styles.tripMeta, { color: palette.textSecondary }]}>
              Belum ada catatan pendakian selesai.
            </Text>
          ) : (
            data?.recent_hikes.map((item) => (
              <View key={item.id} style={[styles.historyRow, { borderBottomColor: palette.borderSubtle }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.historyTitle, { color: palette.textPrimary }]}>{item.trail_name}</Text>
                  <Text style={[styles.historyMeta, { color: palette.textSecondary }]}>
                    {item.mountain} · {item.trip_type} · {item.distance_km ?? '-'} km · +{item.elevation_gain_m ?? '-'} m
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, gap: 16, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  greeting: { fontSize: 12, fontWeight: '600' },
  name: { fontSize: 19, fontWeight: '800', letterSpacing: -0.3 },
  badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  banner: { borderRadius: 14, borderWidth: 1, padding: 12 },
  bannerText: { fontSize: 13, fontWeight: '600' },
  activeCard: { borderRadius: 20, padding: 18, gap: 4 },
  activeLabel: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  activeTitle: { fontSize: 18, fontWeight: '800' },
  activeSub: { fontSize: 13 },
  card: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 10 },
  sectionKicker: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  tripTitle: { fontSize: 19, fontWeight: '800' },
  tripMeta: { fontSize: 13, lineHeight: 19 },
  progressBox: { borderRadius: 14, padding: 12, gap: 6, marginTop: 4 },
  progressLabel: { fontSize: 13, fontWeight: '700', marginBottom: 4 },
  checkRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    paddingVertical: 6,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkText: { fontSize: 13, flex: 1 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  primaryBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700' },
  secondaryBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '700', textAlign: 'center' },
  historyRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyTitle: { fontSize: 15, fontWeight: '700' },
  historyMeta: { fontSize: 13, marginTop: 2 },
});

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/api/client';
import type { MobileTrip } from '../../src/api/types';
import { useTheme } from '../../src/theme/tokens';

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6371000;
  const dLat = rad(lat2 - lat1);
  const dLon = rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function LiveGpsScreen() {
  const { palette } = useTheme();
  const { api } = useAuth();
  const router = useRouter();

  const [trip, setTrip] = useState<MobileTrip | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [paused, setPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [distanceM, setDistanceM] = useState(0);
  const [pointsCount, setPointsCount] = useState(0);
  const [lastCoord, setLastCoord] = useState<{ lat: number; lon: number; elev: number | null } | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const watchRef = useRef<Location.LocationSubscription | null>(null);
  const prevCoordRef = useRef<{ lat: number; lon: number } | null>(null);

  const loadTrip = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.dashboard();
      const active =
        res.upcoming_trips.find((t) => t.status === 'IN_PROGRESS') ?? res.upcoming_trips[0] ?? null;
      setTrip(active);
      setPaused(Boolean(active?.session?.paused_at));
      setElapsedSec(active?.session?.moving_seconds ?? 0);
    } catch {
      setStatusMsg('Gagal memuat data pendakian dari server.');
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void loadTrip();
    return () => {
      watchRef.current?.remove();
    };
  }, [loadTrip]);

  useEffect(() => {
    if (!trip || trip.status !== 'IN_PROGRESS' || paused) return;
    const timer = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [trip, paused]);

  const startLocationWatch = useCallback(
    async (tripId: number) => {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (perm.status !== 'granted') {
          setStatusMsg('Izin lokasi GPS ditolak. Aktifkan izin lokasi pada perangkat Anda.');
          return;
        }
        watchRef.current?.remove();
        watchRef.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            distanceInterval: 8,
            timeInterval: 5000,
          },
          (loc) => {
            const lat = loc.coords.latitude;
            const lon = loc.coords.longitude;
            const elev = loc.coords.altitude ?? null;
            if (prevCoordRef.current) {
              const delta = haversineMeters(prevCoordRef.current.lat, prevCoordRef.current.lon, lat, lon);
              if (delta > 1 && delta < 500) {
                setDistanceM((prev) => prev + delta);
              }
            }
            prevCoordRef.current = { lat, lon };
            setLastCoord({ lat, lon, elev });
            setPointsCount((prev) => prev + 1);
            void api
              .storeTrackPoints(tripId, [
                {
                  latitude: lat,
                  longitude: lon,
                  elevation_m: elev,
                  accuracy_m: loc.coords.accuracy ?? null,
                  recorded_at: new Date().toISOString(),
                },
              ])
              .catch(() => undefined);
          },
        );
      } catch {
        setStatusMsg('Sensor GPS perangkat tidak tersedia. Anda tetap dapat menandai pos secara manual.');
      }
    },
    [api],
  );

  const handleStart = async () => {
    if (!trip) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await api.startTrip(trip.id);
      setTrip(res.trip);
      setPaused(false);
      await startLocationWatch(res.trip.id);
      setStatusMsg('Pelacakan GPS dimulai dan tersinkron ke akun Web.');
    } catch {
      setStatusMsg('Gagal memulai sesi GPS.');
    } finally {
      setBusy(false);
    }
  };

  const handlePauseResume = async () => {
    if (!trip) return;
    setBusy(true);
    try {
      if (paused) {
        await api.resumeTrip(trip.id);
        setPaused(false);
        setStatusMsg('Pelacakan dilanjutkan.');
      } else {
        await api.pauseTrip(trip.id);
        setPaused(true);
        setStatusMsg('Pelacakan dijeda.');
      }
    } catch {
      setStatusMsg('Gagal mengubah status jeda.');
    } finally {
      setBusy(false);
    }
  };

  const handleArrive = async (sequence: number, name: string) => {
    if (!trip) return;
    setBusy(true);
    try {
      await api.arriveCheckpoint(trip.id, sequence);
      await loadTrip();
      setStatusMsg(`Pos ${sequence} (${name}) ditandai tiba.`);
    } catch {
      setStatusMsg('Mulai sesi GPS terlebih dahulu sebelum menandai pos tiba.');
    } finally {
      setBusy(false);
    }
  };

  const handleFinish = async () => {
    if (!trip) return;
    setBusy(true);
    watchRef.current?.remove();
    try {
      await api.finishTrip(trip.id, {
        completion_state: 'COMPLETED',
        distance_m: Math.round(distanceM) || undefined,
        moving_minutes: Math.max(1, Math.round(elapsedSec / 60)),
      });
      setStatusMsg('Pendakian selesai dan tersinkron langsung ke Riwayat Web Desktop.');
      await loadTrip();
    } catch {
      setStatusMsg('Gagal menyelesaikan pendakian.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.canvas }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.heading, { color: palette.textPrimary }]}>Pelacakan GPS Lapangan</Text>

        {statusMsg ? (
          <View style={[styles.banner, { backgroundColor: palette.brand50, borderColor: palette.brand600 }]}>
            <Text style={[styles.bannerText, { color: palette.brand900 }]}>{statusMsg}</Text>
          </View>
        ) : null}

        {loading ? (
          <ActivityIndicator size="large" color={palette.brand700} style={{ marginTop: 32 }} />
        ) : !trip ? (
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
            <Text style={[styles.tripTitle, { color: palette.textPrimary }]}>Belum ada trip siap dilacak</Text>
            <Text style={[styles.meta, { color: palette.textSecondary }]}>
              Buka tab Jelajah, pilih gunung, lalu ketuk Buat Trip & Mulai Rekam GPS.
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/explore')}
              style={[styles.primaryBtn, { backgroundColor: palette.brand700 }]}
            >
              <Text style={[styles.primaryBtnText, { color: palette.onBrand }]}>Pilih Jalur</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={[styles.telemetryCard, { backgroundColor: palette.surfaceForest }]}>
              <Text style={[styles.kicker, { color: palette.gold }]}>
                {trip.status === 'IN_PROGRESS' ? (paused ? 'DIJEDA' : 'SEDANG MEREKAM GPS') : 'SIAP BERANGKAT'}
              </Text>
              <Text style={[styles.telemetryTitle, { color: palette.textForest }]}>{trip.trail.name}</Text>
              <View style={styles.kpiRow}>
                <View style={styles.kpiCol}>
                  <Text style={[styles.kpiLabel, { color: palette.textForestMuted }]}>Durasi</Text>
                  <Text style={[styles.kpiValue, { color: palette.textForest }]}>
                    {formatDuration(elapsedSec)}
                  </Text>
                </View>
                <View style={styles.kpiCol}>
                  <Text style={[styles.kpiLabel, { color: palette.textForestMuted }]}>Jarak GPS</Text>
                  <Text style={[styles.kpiValue, { color: palette.textForest }]}>
                    {(distanceM / 1000).toFixed(2)} km
                  </Text>
                </View>
                <View style={styles.kpiCol}>
                  <Text style={[styles.kpiLabel, { color: palette.textForestMuted }]}>Titik</Text>
                  <Text style={[styles.kpiValue, { color: palette.textForest }]}>{pointsCount}</Text>
                </View>
              </View>
              {lastCoord ? (
                <Text style={[styles.coordLine, { color: palette.textForestMuted }]}>
                  Koordinat: {lastCoord.lat.toFixed(5)}, {lastCoord.lon.toFixed(5)}
                  {lastCoord.elev !== null ? ` (${Math.round(lastCoord.elev)} m)` : ''}
                </Text>
              ) : null}
            </View>

            <View style={styles.actionRow}>
              {trip.status !== 'IN_PROGRESS' ? (
                <Pressable
                  onPress={handleStart}
                  disabled={busy}
                  style={[styles.primaryBtn, { backgroundColor: palette.brand700, flex: 1 }]}
                >
                  <Text style={[styles.primaryBtnText, { color: palette.onBrand }]}>Mulai Rekam GPS</Text>
                </Pressable>
              ) : (
                <>
                  <Pressable
                    onPress={handlePauseResume}
                    disabled={busy}
                    style={[
                      styles.secondaryBtn,
                      { borderColor: palette.controlBorder, backgroundColor: palette.surface },
                    ]}
                  >
                    <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>
                      {paused ? 'Lanjutkan' : 'Jeda'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={handleFinish}
                    disabled={busy}
                    style={[styles.primaryBtn, { backgroundColor: palette.brand700, flex: 1 }]}
                  >
                    <Text style={[styles.primaryBtnText, { color: palette.onBrand }]}>
                      Selesaikan & Sinkron Web
                    </Text>
                  </Pressable>
                </>
              )}
            </View>

            <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
              <Text style={[styles.kicker, { color: palette.textMuted }]}>TANDAI POS TIBA</Text>
              {trip.trail.checkpoints.map((cp) => {
                const reached = (trip.session?.reached_checkpoint_sequence ?? 0) >= cp.sequence;
                return (
                  <View key={cp.id} style={[styles.cpRow, { borderBottomColor: palette.borderSubtle }]}>
                    <View
                      style={[
                        styles.cpNum,
                        { backgroundColor: reached ? palette.brand700 : palette.accentPos },
                      ]}
                    >
                      <Text
                        style={{
                          color: reached ? palette.onBrand : palette.accentPosInk,
                          fontWeight: '800',
                          fontSize: 12,
                        }}
                      >
                        {cp.sequence}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cpTitle, { color: palette.textPrimary }]}>{cp.name}</Text>
                      <Text style={[styles.meta, { color: palette.textSecondary }]}>
                        {cp.elevation_m ? `${cp.elevation_m} mdpl` : 'Pos jalur'}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => handleArrive(cp.sequence, cp.name)}
                      disabled={busy || trip.status !== 'IN_PROGRESS' || reached}
                      style={[
                        styles.arriveBtn,
                        {
                          backgroundColor: reached ? palette.brand100 : palette.surfaceSunken,
                          borderColor: reached ? palette.brand600 : palette.controlBorder,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          color: reached ? palette.brand900 : palette.textPrimary,
                        }}
                      >
                        {reached ? 'Tiba' : 'Tandai tiba'}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, gap: 16, paddingBottom: 36 },
  heading: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  banner: { borderRadius: 14, borderWidth: 1, padding: 12 },
  bannerText: { fontSize: 13, fontWeight: '600' },
  telemetryCard: { borderRadius: 22, padding: 20, gap: 12 },
  kicker: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  telemetryTitle: { fontSize: 19, fontWeight: '800' },
  kpiRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  kpiCol: { flex: 1, gap: 2 },
  kpiLabel: { fontSize: 12 },
  kpiValue: { fontSize: 20, fontWeight: '800', fontVariant: ['tabular-nums'] },
  coordLine: { fontSize: 12, fontVariant: ['tabular-nums'] },
  actionRow: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700' },
  secondaryBtn: {
    minHeight: 48,
    minWidth: 100,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '700' },
  card: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 10 },
  tripTitle: { fontSize: 18, fontWeight: '800' },
  meta: { fontSize: 13, lineHeight: 18 },
  cpRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1 },
  cpNum: { width: 28, height: 28, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  cpTitle: { fontSize: 14, fontWeight: '700' },
  arriveBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

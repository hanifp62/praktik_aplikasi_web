import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../../src/api/client';
import type { MobileTrailDetailResponse, MobileWeatherResponse } from '../../src/api/types';
import { MapWebView } from '../../src/components/MapWebView';
import { useTheme } from '../../src/theme/tokens';

export default function TrailDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { palette } = useTheme();
  const { api } = useAuth();
  const router = useRouter();

  const [detail, setDetail] = useState<MobileTrailDetailResponse | null>(null);
  const [weather, setWeather] = useState<MobileWeatherResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      const [detailRes, weatherRes] = await Promise.all([
        api.trailDetail(slug),
        api.weather(slug),
      ]);
      setDetail(detailRes);
      setWeather(weatherRes);
    } catch {
      setError('Gagal memuat detail jalur atau prakiraan cuaca BMKG.');
    } finally {
      setLoading(false);
    }
  }, [api, slug]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleStartTrip = async () => {
    if (!detail) return;
    setCreating(true);
    setError(null);
    try {
      const res = await api.createTrip({
        trail_slug: detail.trail.slug,
        trip_type: detail.trail.camping_available ? 'CAMPING' : 'TEKTOK',
        participants_count: 1,
      });
      await api.startTrip(res.trip.id);
      router.replace('/(tabs)/hike');
    } catch {
      setError('Gagal memulai sesi GPS. Periksa apakah masih ada pendakian aktif lain.');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: palette.canvas }]}>
        <ActivityIndicator size="large" color={palette.brand700} />
      </View>
    );
  }

  if (!detail) {
    return (
      <View style={[styles.center, { backgroundColor: palette.canvas, padding: 20 }]}>
        <Text style={{ color: palette.textPrimary, fontSize: 15, textAlign: 'center' }}>
          {error ?? 'Jalur tidak ditemukan.'}
        </Text>
      </View>
    );
  }

  const startPoint = detail.map?.geometry?.coordinates?.[0] ?? null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.canvas }}
      contentContainerStyle={styles.content}
    >
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
        <Text style={[styles.title, { color: palette.textPrimary }]}>{detail.trail.name}</Text>
        <Text style={[styles.sub, { color: palette.textSecondary }]}>
          {detail.trail.mountain ?? '-'} · {detail.trail.province ?? '-'} · {detail.trail.elevation_mdpl} mdpl
        </Text>
        <View style={styles.metricGrid}>
          <View style={[styles.metricBox, { backgroundColor: palette.surfaceSunken }]}>
            <Text style={[styles.metricLabel, { color: palette.textMuted }]}>Jarak</Text>
            <Text style={[styles.metricVal, { color: palette.textPrimary }]}>
              {detail.trail.distance_km ?? '-'} km
            </Text>
          </View>
          <View style={[styles.metricBox, { backgroundColor: palette.surfaceSunken }]}>
            <Text style={[styles.metricLabel, { color: palette.textMuted }]}>Tanjakan</Text>
            <Text style={[styles.metricVal, { color: palette.textPrimary }]}>
              +{detail.trail.elevation_gain_m ?? '-'} m
            </Text>
          </View>
          <View style={[styles.metricBox, { backgroundColor: palette.surfaceSunken }]}>
            <Text style={[styles.metricLabel, { color: palette.textMuted }]}>Status Resmi</Text>
            <Text style={[styles.metricVal, { color: palette.brandInk }]}>
              {detail.official_status?.statusLabel ?? 'Belum diketahui'}
            </Text>
          </View>
        </View>

        <Text style={[styles.sub, { color: palette.textMuted }]}>
          Status resmi menjelaskan ketentuan pengelola, bukan jaminan keselamatan.
        </Text>

        {detail.route_fit ? (
          <View style={[styles.fitBox, { backgroundColor: palette.brand50, borderColor: palette.brand600 }]}>
            <Text style={[styles.fitTitle, { color: palette.brand900 }]}>
              Kecocokan rute: {detail.route_fit.labelText}
            </Text>
            {detail.route_fit.alasan ? (
              <Text style={[styles.fitDesc, { color: palette.brand900 }]}>{detail.route_fit.alasan}</Text>
            ) : null}
          </View>
        ) : null}

        {error ? (
          <Text style={[styles.errorText, { color: palette.danger700 }]}>{error}</Text>
        ) : null}

        <Pressable
          onPress={handleStartTrip}
          disabled={creating}
          style={[styles.primaryBtn, { backgroundColor: palette.brand700, opacity: creating ? 0.65 : 1 }]}
        >
          <Text style={[styles.primaryBtnText, { color: palette.onBrand }]}>
            {creating ? 'Menyiapkan sesi GPS...' : 'Buat Trip & Mulai Rekam GPS'}
          </Text>
        </Pressable>
      </View>

      {startPoint ? (
        <MapWebView
          pins={[
            {
              slug: detail.trail.slug,
              name: detail.trail.name,
              mountain: detail.trail.mountain ?? detail.trail.name,
              coordinates: startPoint,
              geometry: detail.map?.geometry ?? null,
            },
          ]}
          height={250}
        />
      ) : null}

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
        <Text style={[styles.kicker, { color: palette.brandInk }]}>PRAKIRAAN CUACA BMKG LIVE</Text>
        <Text style={[styles.sub, { color: palette.textSecondary }]}>
          Wilayah acuan: {weather?.reference_area ?? '-'} ({weather?.adm4_code ?? '-'})
        </Text>
        {weather?.available && weather.forecast.length > 0 ? (
          weather.forecast.slice(0, 6).map((row, idx) => (
            <View key={idx} style={[styles.rowItem, { borderBottomColor: palette.borderSubtle }]}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>
                {row.local_datetime ?? row.forecast_at ?? 'Slot cuaca'}
              </Text>
              <Text style={[styles.rowMeta, { color: palette.textSecondary }]}>
                {row.description ?? '-'} · {row.temperature_c ?? '-'} C · Lembap {row.humidity_percent ?? '-'}% ·
                Angin {row.wind_speed_kmh ?? '-'} km/jam
              </Text>
            </View>
          ))
        ) : (
          <Text style={[styles.rowMeta, { color: palette.textSecondary }]}>
            {weather?.message ?? 'Data BMKG belum tersedia saat ini.'}
          </Text>
        )}
      </View>

      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
        <Text style={[styles.kicker, { color: palette.textMuted }]}>DAFTAR POS PENDAKIAN</Text>
        {detail.checkpoints.map((cp) => (
          <View key={cp.id} style={[styles.cpRow, { borderBottomColor: palette.borderSubtle }]}>
            <View style={[styles.cpBadge, { backgroundColor: palette.accentPos }]}>
              <Text style={{ color: palette.accentPosInk, fontWeight: '800', fontSize: 12 }}>{cp.urutan}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: palette.textPrimary }]}>{cp.nama}</Text>
              <Text style={[styles.rowMeta, { color: palette.textSecondary }]}>
                {cp.elevasi ?? 'Elevasi belum dicatat'}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 18, gap: 16, paddingBottom: 36 },
  card: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 10 },
  title: { fontSize: 21, fontWeight: '800', letterSpacing: -0.3 },
  sub: { fontSize: 13, lineHeight: 19 },
  kicker: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  metricGrid: { flexDirection: 'row', gap: 8, marginTop: 4 },
  metricBox: { flex: 1, borderRadius: 14, padding: 12, gap: 4 },
  metricLabel: { fontSize: 12, fontWeight: '700' },
  metricVal: { fontSize: 14, fontWeight: '800' },
  fitBox: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 4 },
  fitTitle: { fontSize: 14, fontWeight: '800' },
  fitDesc: { fontSize: 13, lineHeight: 18 },
  errorText: { fontSize: 13, fontWeight: '600' },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnText: { fontSize: 15, fontWeight: '700' },
  rowItem: { paddingVertical: 10, borderBottomWidth: 1, gap: 2 },
  rowTitle: { fontSize: 14, fontWeight: '700' },
  rowMeta: { fontSize: 13, lineHeight: 18 },
  cpRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  cpBadge: { width: 28, height: 28, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
});

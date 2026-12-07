import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/api/client';
import type { MobileTrailSummary } from '../../src/api/types';
import { MapWebView } from '../../src/components/MapWebView';
import { useTheme } from '../../src/theme/tokens';

export default function ExploreScreen() {
  const { palette } = useTheme();
  const { api } = useAuth();
  const router = useRouter();

  const [query, setQuery] = useState('');
  const [styleFilter, setStyleFilter] = useState<'ALL' | 'TEKTOK' | 'CAMPING'>('ALL');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [trails, setTrails] = useState<MobileTrailSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.trails({
        q: query.trim() || undefined,
        gaya: styleFilter === 'ALL' ? undefined : styleFilter,
      });
      setTrails(res.data);
    } catch {
      setTrails([]);
    } finally {
      setLoading(false);
    }
  }, [api, query, styleFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 200);
    return () => clearTimeout(timer);
  }, [load]);

  const mapPins = useMemo(
    () =>
      trails
        .filter((t) => Array.isArray(t.start_point))
        .map((t) => ({
          slug: t.slug,
          name: t.name,
          mountain: t.mountain,
          coordinates: t.start_point as [number, number],
          geometry: t.geometry,
        })),
    [trails],
  );

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.canvas }]} edges={['top']}>
      <View style={styles.topArea}>
        <Text style={[styles.heading, { color: palette.textPrimary }]}>Jelajah & peta</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Cari gunung, jalur, atau provinsi..."
          placeholderTextColor={palette.textMuted}
          style={[
            styles.search,
            {
              backgroundColor: palette.surface,
              borderColor: palette.controlBorder,
              color: palette.textPrimary,
            },
          ]}
        />

        <View style={styles.filterRow}>
          {(['ALL', 'TEKTOK', 'CAMPING'] as const).map((item) => {
            const active = styleFilter === item;
            const label = item === 'ALL' ? 'Semua' : item === 'TEKTOK' ? 'Tektok' : 'Camping';
            return (
              <Pressable
                key={item}
                onPress={() => setStyleFilter(item)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? palette.brand700 : palette.surface,
                    borderColor: active ? palette.brand700 : palette.borderSubtle,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? palette.onBrand : palette.textPrimary }]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}

          <View style={styles.spacer} />

          <Pressable
            onPress={() => setViewMode(viewMode === 'list' ? 'map' : 'list')}
            style={[
              styles.chip,
              {
                backgroundColor: palette.brand100,
                borderColor: palette.brand600,
              },
            ]}
          >
            <Text style={[styles.chipText, { color: palette.brand900 }]}>
              {viewMode === 'list' ? 'Lihat Peta' : 'Lihat Daftar'}
            </Text>
          </Pressable>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={palette.brand700} style={{ marginTop: 32 }} />
      ) : viewMode === 'map' ? (
        <View style={styles.mapWrap}>
          <MapWebView
            pins={mapPins}
            height={480}
            onSelectPin={(slug) => router.push(`/trail/${slug}`)}
          />
          <Text style={[styles.mapHint, { color: palette.textSecondary }]}>
            Ketuk pin gunung pada peta Satelit atau Topografi untuk membuka detail jalur dan cuaca BMKG.
          </Text>
        </View>
      ) : (
        <FlatList
          data={trails}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/trail/${item.slug}`)}
              style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}
            >
              <View style={styles.cardHead}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>{item.name}</Text>
                  <Text style={[styles.cardSub, { color: palette.textSecondary }]}>
                    {item.mountain} · {item.province} · {item.elevation_mdpl} mdpl
                  </Text>
                </View>
                <View style={[styles.statusPill, { backgroundColor: palette.brand100 }]}>
                  <Text style={[styles.statusText, { color: palette.brand900 }]}>
                    {item.official_status.label}
                  </Text>
                </View>
              </View>
              <Text style={[styles.metrics, { color: palette.textSecondary }]}>
                {item.distance_km ?? '-'} km · +{item.elevation_gain_m ?? '-'} m · {item.duration_label} ·{' '}
                {item.trip_style}
              </Text>
              {item.route_fit ? (
                <Text style={[styles.fitLine, { color: palette.brandInk }]}>
                  Kecocokan rute: {item.route_fit.text}
                </Text>
              ) : null}
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topArea: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 8, gap: 10 },
  heading: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  search: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  spacer: { flex: 1 },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { fontSize: 13, fontWeight: '700' },
  mapWrap: { padding: 18, gap: 10 },
  mapHint: { fontSize: 13, lineHeight: 19 },
  listContent: { padding: 18, gap: 12, paddingBottom: 32 },
  card: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 8 },
  cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  cardTitle: { fontSize: 16, fontWeight: '800' },
  cardSub: { fontSize: 13, marginTop: 2 },
  statusPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  statusText: { fontSize: 12, fontWeight: '700' },
  metrics: { fontSize: 13 },
  fitLine: { fontSize: 13, fontWeight: '700' },
});

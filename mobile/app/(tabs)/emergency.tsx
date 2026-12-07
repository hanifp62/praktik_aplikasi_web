import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../src/theme/tokens';

export default function EmergencyScreen() {
  const { palette } = useTheme();
  const [coords, setCoords] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const readLocation = async () => {
    setBusy(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setCoords('Izin lokasi belum diberikan.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setCoords(
        `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)} (elevasi ${
          pos.coords.altitude !== null ? Math.round(pos.coords.altitude) : '-'
        } m)`,
      );
    } catch {
      setCoords('Koordinat GPS belum terbaca.');
    } finally {
      setBusy(false);
    }
  };

  const shareCoords = async () => {
    if (!coords) return;
    await Share.share({
      message: `Koordinat darurat Memount: ${coords}. Hubungi 112 (Darurat Nasional) atau 115 (BASARNAS).`,
    });
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.canvas }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.heading, { color: palette.textPrimary }]}>Kartu Darurat & SOS</Text>

        <View style={[styles.sosCard, { backgroundColor: palette.danger50, borderColor: palette.danger600 }]}>
          <Text style={[styles.kicker, { color: palette.danger900 }]}>NOMOR DARURAT RESMI INDONESIA</Text>
          <Text style={[styles.desc, { color: palette.danger900 }]}>
            Gunakan panggilan darurat 112 (Nasional) atau 115 (BASARNAS) bila terjadi kecelakaan,
            hipotermia, atau tersesat di jalur pendakian.
          </Text>

          <View style={styles.callRow}>
            <Pressable
              onPress={() => void Linking.openURL('tel:112')}
              style={[styles.dangerBtn, { backgroundColor: palette.danger700 }]}
            >
              <Text style={styles.dangerBtnText}>Panggil 112</Text>
            </Pressable>
            <Pressable
              onPress={() => void Linking.openURL('tel:115')}
              style={[styles.dangerBtn, { backgroundColor: palette.danger600 }]}
            >
              <Text style={styles.dangerBtnText}>BASARNAS 115</Text>
            </Pressable>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
          <Text style={[styles.kicker, { color: palette.brandInk }]}>KOORDINAT GPS SAAT INI</Text>
          <Text style={[styles.coordBox, { color: palette.textPrimary, backgroundColor: palette.surfaceSunken }]}>
            {coords ?? 'Tekan tombol di bawah untuk membaca koordinat GPS terakhir.'}
          </Text>
          <View style={styles.callRow}>
            <Pressable
              onPress={readLocation}
              disabled={busy}
              style={[styles.primaryBtn, { backgroundColor: palette.brand700 }]}
            >
              <Text style={[styles.primaryBtnText, { color: palette.onBrand }]}>
                {busy ? 'Membaca GPS...' : 'Baca Koordinat GPS'}
              </Text>
            </Pressable>
            {coords ? (
              <Pressable
                onPress={shareCoords}
                style={[styles.secondaryBtn, { borderColor: palette.controlBorder }]}
              >
                <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>Bagikan</Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
          <Text style={[styles.kicker, { color: palette.textMuted }]}>CATATAN TANGGUNG JAWAB</Text>
          <Text style={[styles.desc, { color: palette.textSecondary }]}>
            Memount membantu membaca data jalur dan kondisi resmi, tetapi tidak menggantikan
            keputusan pendaki di lapangan.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 18, gap: 16, paddingBottom: 32 },
  heading: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  sosCard: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 12 },
  card: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 12 },
  kicker: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  desc: { fontSize: 14, lineHeight: 20 },
  callRow: { flexDirection: 'row', gap: 10 },
  dangerBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  coordBox: {
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  primaryBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700' },
  secondaryBtn: {
    minHeight: 48,
    minWidth: 96,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '700' },
});

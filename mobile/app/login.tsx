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
import { getApiBaseUrl, MobileApiError, useAuth } from '../src/api/client';
import { MemountLogo } from '../src/components/MemountLogo';
import { useTheme } from '../src/theme/tokens';

export default function LoginScreen() {
  const { palette } = useTheme();
  const { signInWithPassword, signInDemo } = useAuth();
  const [email, setEmail] = useState('budi@contoh.memount.id');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);
    setBusy(true);
    try {
      await signInWithPassword(email.trim(), password);
    } catch (err) {
      setError(err instanceof MobileApiError ? err.message : 'Gagal masuk. Periksa koneksi jaringan Anda.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setBusy(true);
    try {
      await signInDemo();
    } catch (err) {
      setError(err instanceof MobileApiError ? err.message : 'Akun demo belum tersedia di server ini.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.canvas }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={[styles.heroCard, { backgroundColor: palette.surfaceForest }]}>
            <View style={styles.brandRow}>
              <MemountLogo size={48} badge />
              <View>
                <Text style={[styles.brandName, { color: palette.textForest }]}>Memount Mobile</Text>
                <Text style={[styles.brandSub, { color: palette.textForestMuted }]}>
                  Pendamping GPS lapangan, paket luring, dan cuaca BMKG
                </Text>
              </View>
            </View>
            <Text style={[styles.heroNote, { color: palette.textForestMuted }]}>
              Tersinkron langsung ke akun Web Desktop Memount. Setiap titik GPS, pos tiba, dan hasil
              pendakian akan langsung muncul di Beranda dan Riwayat Web Anda.
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
            <Text style={[styles.title, { color: palette.textPrimary }]}>Masuk ke akun Memount</Text>

            {error ? (
              <View style={[styles.alert, { backgroundColor: palette.danger50, borderColor: palette.danger600 }]}>
                <Text style={[styles.alertText, { color: palette.danger900 }]}>{error}</Text>
              </View>
            ) : null}

            <Text style={[styles.label, { color: palette.textSecondary }]}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="nama@email.id"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                {
                  color: palette.textPrimary,
                  backgroundColor: palette.canvas,
                  borderColor: palette.controlBorder,
                },
              ]}
            />

            <Text style={[styles.label, { color: palette.textSecondary }]}>Kata sandi</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="Masukkan kata sandi"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                {
                  color: palette.textPrimary,
                  backgroundColor: palette.canvas,
                  borderColor: palette.controlBorder,
                },
              ]}
            />

            <Pressable
              onPress={handleLogin}
              disabled={busy || !email.trim() || !password}
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: palette.brand700,
                  opacity: busy || !email.trim() || !password ? 0.6 : 1,
                },
              ]}
            >
              {busy ? (
                <ActivityIndicator color={palette.onBrand} />
              ) : (
                <Text style={[styles.primaryBtnText, { color: palette.onBrand }]}>Masuk</Text>
              )}
            </Pressable>

            <Pressable
              onPress={handleDemo}
              disabled={busy}
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: palette.brand50,
                  borderColor: palette.brand600,
                  opacity: busy ? 0.6 : 1,
                },
              ]}
            >
              <Text style={[styles.secondaryBtnText, { color: palette.brand900 }]}>
                Masuk Cepat Akun Contoh (Budi Setiawan)
              </Text>
            </Pressable>

            <Text style={[styles.serverHint, { color: palette.textMuted }]}>
              Server API: {getApiBaseUrl()}
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  container: { padding: 20, gap: 16, justifyContent: 'center', flexGrow: 1 },
  heroCard: { borderRadius: 22, padding: 20, gap: 12 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandName: { fontSize: 20, fontWeight: '800', letterSpacing: -0.3 },
  brandSub: { fontSize: 13, marginTop: 2 },
  heroNote: { fontSize: 13, lineHeight: 19 },
  card: { borderRadius: 20, padding: 20, borderWidth: 1, gap: 10 },
  title: { fontSize: 18, fontWeight: '800', marginBottom: 4 },
  label: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryBtnText: { fontSize: 15, fontWeight: '700' },
  secondaryBtn: {
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  alert: { borderRadius: 12, borderWidth: 1, padding: 12 },
  alertText: { fontSize: 13, fontWeight: '600' },
  serverHint: { fontSize: 12, textAlign: 'center', marginTop: 6 },
});

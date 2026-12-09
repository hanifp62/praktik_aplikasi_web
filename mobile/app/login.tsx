import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { getApiBaseUrl, MobileApiError, useAuth } from '../src/api/client';
import { MemountLogo } from '../src/components/MemountLogo';
import { useTheme } from '../src/theme/tokens';

function GoogleMark() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3a7.17 7.17 0 0 1-10.68-3.77H1.39v3.09A12 12 0 0 0 12 24Z"
      />
      <Path
        fill="#FBBC05"
        d="M5.38 14.33a7.2 7.2 0 0 1 0-4.66V6.58H1.39a12 12 0 0 0 0 10.84l3.99-3.09Z"
      />
      <Path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.39 6.58l3.99 3.09A7.16 7.16 0 0 1 12 4.75Z"
      />
    </Svg>
  );
}

export default function LoginScreen() {
  const { palette } = useTheme();
  const { signInWithPassword, signUpWithPassword, signInDemo } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Nama lengkap wajib diisi.');
        return;
      }
      if (password !== passwordConfirmation) {
        setError('Konfirmasi kata sandi tidak sama dengan kata sandi.');
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithPassword(email.trim(), password);
      } else {
        await signUpWithPassword(name.trim(), email.trim(), password, passwordConfirmation);
      }
    } catch (err) {
      setError(
        err instanceof MobileApiError
          ? err.message
          : mode === 'login'
            ? 'Gagal masuk. Periksa koneksi jaringan Anda.'
            : 'Gagal mendaftar akun. Periksa koneksi jaringan Anda.',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError(null);
    const url = `${getApiBaseUrl()}/auth/google/redirect?intent=mobile&mode=${mode}`;
    try {
      await Linking.openURL(url);
    } catch {
      setError('Gagal membuka halaman autentikasi Google di peramban perangkat.');
    }
  };

  const handleForgotPassword = async () => {
    const url = `${getApiBaseUrl()}/forgot-password`;
    await Linking.openURL(url).catch(() => undefined);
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

  const submitDisabled =
    busy ||
    !email.trim() ||
    !password ||
    (mode === 'register' && (!name.trim() || !passwordConfirmation));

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
            <Text style={[styles.title, { color: palette.textPrimary }]}>
              {mode === 'login' ? 'Masuk ke akun Memount' : 'Buat akun Memount'}
            </Text>

            {error ? (
              <View style={[styles.alert, { backgroundColor: palette.danger50, borderColor: palette.danger600 }]}>
                <Text style={[styles.alertText, { color: palette.danger900 }]}>{error}</Text>
              </View>
            ) : null}

            {mode === 'register' ? (
              <>
                <Text style={[styles.label, { color: palette.textSecondary }]}>Nama Lengkap</Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  placeholder="Nama lengkap Anda"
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
              </>
            ) : null}

            <Text style={[styles.label, { color: palette.textSecondary }]}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="anda@contoh.id"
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

            <View style={styles.labelRow}>
              <Text style={[styles.label, { color: palette.textSecondary }]}>Kata sandi</Text>
              {mode === 'login' ? (
                <Pressable onPress={handleForgotPassword} hitSlop={8}>
                  <Text style={[styles.linkText, { color: palette.brand700 }]}>Lupa kata sandi?</Text>
                </Pressable>
              ) : null}
            </View>
            <View style={styles.passwordWrap}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                placeholder={mode === 'login' ? 'Masukkan kata sandi' : 'Minimal 8 karakter'}
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.input,
                  styles.passwordInput,
                  {
                    color: palette.textPrimary,
                    backgroundColor: palette.canvas,
                    borderColor: palette.controlBorder,
                  },
                ]}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                accessibilityLabel={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                style={styles.eyeBtn}
              >
                <Text style={[styles.eyeText, { color: palette.textSecondary }]}>
                  {showPassword ? 'Tutup' : 'Lihat'}
                </Text>
              </Pressable>
            </View>

            {mode === 'register' ? (
              <>
                <Text style={[styles.label, { color: palette.textSecondary }]}>Konfirmasi kata sandi</Text>
                <TextInput
                  value={passwordConfirmation}
                  onChangeText={setPasswordConfirmation}
                  secureTextEntry={!showPassword}
                  placeholder="Ulangi kata sandi"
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
              </>
            ) : null}

            <Pressable
              onPress={handleSubmit}
              disabled={submitDisabled}
              style={[
                styles.primaryBtn,
                {
                  backgroundColor: palette.brand700,
                  opacity: submitDisabled ? 0.6 : 1,
                },
              ]}
            >
              {busy ? (
                <ActivityIndicator color={palette.onBrand} />
              ) : (
                <Text style={[styles.primaryBtnText, { color: palette.onBrand }]}>
                  {mode === 'login' ? 'Masuk' : 'Buat akun'}
                </Text>
              )}
            </Pressable>

            <View style={styles.dividerRow}>
              <View style={[styles.dividerLine, { backgroundColor: palette.borderSubtle }]} />
              <Text style={[styles.dividerText, { color: palette.textMuted }]}>ATAU</Text>
              <View style={[styles.dividerLine, { backgroundColor: palette.borderSubtle }]} />
            </View>

            <Pressable
              onPress={handleGoogleAuth}
              disabled={busy}
              style={[
                styles.googleBtn,
                {
                  backgroundColor: palette.canvas,
                  borderColor: palette.controlBorder,
                  opacity: busy ? 0.6 : 1,
                },
              ]}
            >
              <GoogleMark />
              <Text style={[styles.googleBtnText, { color: palette.textPrimary }]}>
                {mode === 'register' ? 'Daftar dengan Google' : 'Lanjutkan dengan Google'}
              </Text>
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

            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: palette.textSecondary }]}>
                {mode === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}
              </Text>
              <Pressable
                onPress={() => {
                  setError(null);
                  setMode(mode === 'login' ? 'register' : 'login');
                }}
                hitSlop={8}
                style={styles.switchBtn}
              >
                <Text style={[styles.linkText, { color: palette.brand700 }]}>
                  {mode === 'login' ? 'Buat akun' : 'Masuk'}
                </Text>
              </Pressable>
            </View>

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
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  label: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  linkText: { fontSize: 13, fontWeight: '700' },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  passwordWrap: { position: 'relative', justifyContent: 'center' },
  passwordInput: { paddingRight: 64 },
  eyeBtn: {
    position: 'absolute',
    right: 6,
    minHeight: 44,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyeText: { fontSize: 13, fontWeight: '600' },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryBtnText: { fontSize: 15, fontWeight: '700' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 4 },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8 },
  googleBtn: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 14,
  },
  googleBtnText: { fontSize: 15, fontWeight: '700' },
  secondaryBtn: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: 4 },
  switchLabel: { fontSize: 13 },
  switchBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  alert: { borderRadius: 12, borderWidth: 1, padding: 12 },
  alertText: { fontSize: 13, fontWeight: '600' },
  serverHint: { fontSize: 12, textAlign: 'center', marginTop: 4 },
});

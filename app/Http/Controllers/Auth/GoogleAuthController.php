<?php

namespace App\Http\Controllers\Auth;

use App\Exceptions\GoogleAuthException;
use App\Http\Controllers\Controller;
use App\Models\MobileApiToken;
use App\Services\Auth\GoogleAuthService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

/**
 * Pengendali alur OAuth 2.0 Authorization Code + PKCE (S256) untuk Masuk & Daftar dengan Google.
 *
 * Bekerja seragam untuk Web Desktop (`/login`, `/register`) dan Mobile PWA (`/mobile`):
 * token identitas Google tidak pernah dikirim ke JavaScript peramban, state + nonce + PKCE
 * verifier disimpan satu kali di sesi server, dan sesi diregenerasi saat masuk.
 */
class GoogleAuthController extends Controller
{
    private const SESSION_KEY = 'google_oauth_state';

    private const STATE_TTL_SECONDS = 900;

    public function redirect(Request $request, GoogleAuthService $googleAuth): RedirectResponse
    {
        $intent = $request->query('intent') === 'mobile' ? 'mobile' : 'web';
        $mode = $request->query('mode') === 'register' ? 'register' : 'login';

        if (! $googleAuth->isConfigured()) {
            return $this->gagalKembali(
                $intent,
                $mode,
                'Masuk dengan Google belum diaktifkan pada server ini. Lengkapi GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET di pengaturan server, atau lanjutkan dengan email dan kata sandi.'
            );
        }

        $state = bin2hex(random_bytes(32));
        $nonce = bin2hex(random_bytes(32));
        $pkce = $googleAuth->generatePkcePair();

        $request->session()->put(self::SESSION_KEY, [
            'state' => $state,
            'nonce' => $nonce,
            'verifier' => $pkce['verifier'],
            'intent' => $intent,
            'mode' => $mode,
            'created_at' => now()->timestamp,
        ]);

        return redirect()->away(
            $googleAuth->buildAuthorizationUrl($request, $state, $nonce, $pkce['challenge'])
        );
    }

    public function callback(Request $request, GoogleAuthService $googleAuth): RedirectResponse
    {
        $saved = $request->session()->pull(self::SESSION_KEY);
        $intent = is_array($saved) && ($saved['intent'] ?? null) === 'mobile' ? 'mobile' : 'web';
        $mode = is_array($saved) && ($saved['mode'] ?? null) === 'register' ? 'register' : 'login';

        $providerError = $request->query('error');

        if (is_string($providerError) && $providerError !== '') {
            $pesan = $providerError === 'access_denied'
                ? 'Proses masuk dengan Google dibatalkan.'
                : 'Google mengembalikan galat autentikasi. Silakan coba lagi.';

            return $this->gagalKembali($intent, $mode, $pesan);
        }

        if (! is_array($saved)) {
            return $this->gagalKembali($intent, $mode, 'Sesi autentikasi Google tidak ditemukan atau sudah dipakai. Silakan coba lagi.');
        }

        $createdAt = (int) ($saved['created_at'] ?? 0);

        if ($createdAt <= 0 || (now()->timestamp - $createdAt) > self::STATE_TTL_SECONDS) {
            return $this->gagalKembali($intent, $mode, 'Sesi autentikasi Google sudah kedaluwarsa. Silakan ulangi dari awal.');
        }

        $incomingState = $request->query('state');
        $expectedState = (string) ($saved['state'] ?? '');
        $code = $request->query('code');
        $verifier = (string) ($saved['verifier'] ?? '');
        $nonce = (string) ($saved['nonce'] ?? '');

        if (
            ! is_string($incomingState)
            || $expectedState === ''
            || ! hash_equals($expectedState, $incomingState)
            || ! is_string($code)
            || trim($code) === ''
            || $verifier === ''
            || $nonce === ''
        ) {
            return $this->gagalKembali($intent, $mode, 'Parameter autentikasi Google tidak cocok. Silakan coba lagi.');
        }

        try {
            $idToken = $googleAuth->exchangeAuthorizationCode($request, $code, $verifier);
            $identity = $googleAuth->verifyIdToken($idToken, $nonce);
            $result = $googleAuth->findOrCreateUser($identity);
        } catch (GoogleAuthException $galat) {
            return $this->gagalKembali($intent, $mode, $galat->getMessage());
        }

        $user = $result['user'];
        $isNew = $result['is_new'];

        Auth::login($user, true);
        $request->session()->regenerate();

        $pesanSukses = $isNew
            ? 'Akun Memount berhasil dibuat dan masuk dengan Google.'
            : 'Berhasil masuk dengan akun Google.';

        if ($intent === 'mobile') {
            $issued = MobileApiToken::issueFor($user, 'Memount Mobile · PWA (Google)', 'pwa');
            $request->session()->put('mobile_pwa_bearer_token', $issued['plainText']);

            return redirect()->route('mobile.home')->with('status', $pesanSukses);
        }

        if ($isNew || ! $user->hasCompletedProfile()) {
            return redirect(route('onboarding', absolute: false))->with('status', $pesanSukses);
        }

        return redirect()->intended(route('dashboard', absolute: false))->with('status', $pesanSukses);
    }

    private function gagalKembali(string $intent, string $mode, string $pesan): RedirectResponse
    {
        if ($intent === 'mobile') {
            return redirect()->route('mobile.home')->withErrors(['google' => $pesan]);
        }

        $tujuan = $mode === 'register' ? route('register', absolute: false) : route('login', absolute: false);

        return redirect($tujuan)->withErrors(['google' => $pesan]);
    }
}

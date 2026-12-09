<?php

namespace App\Http\Controllers\Auth;

use App\Exceptions\GoogleAuthException;
use App\Http\Controllers\Controller;
use App\Models\MobileApiToken;
use App\Models\User;
use App\Services\Auth\GoogleAuthService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;

/**
 * Pengendali alur Masuk & Daftar dengan Google untuk Web Desktop (`/login`, `/register`)
 * dan Mobile PWA (`/mobile`).
 *
 * Mendukung dua jalur resmi yang sama-sama memverifikasi tanda tangan RS256 JWT terhadap JWKS
 * resmi Google di sisi server:
 * 1. OAuth 2.0 Authorization Code + PKCE S256 langsung ke Google (prioritas utama bila
 *    `GOOGLE_CLIENT_ID` dan `GOOGLE_CLIENT_SECRET` tersedia).
 * 2. Jembatan Firebase Identity Toolkit (`GOOGLE_FIREBASE_PROJECT_ID` +
 *    `GOOGLE_FIREBASE_AUTH_BRIDGE_URL`) dengan serah-terima fragmen URL ke POST satu asal
 *    ber-CSRF sehingga cookie sesi SameSite=Lax dan CSP ketat Memount tetap utuh.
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

        if ($googleAuth->isDirectOAuthConfigured()) {
            $nonce = bin2hex(random_bytes(32));
            $pkce = $googleAuth->generatePkcePair();

            $request->session()->put(self::SESSION_KEY, [
                'provider' => 'direct',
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

        $request->session()->put(self::SESSION_KEY, [
            'provider' => 'firebase',
            'state' => $state,
            'intent' => $intent,
            'mode' => $mode,
            'created_at' => now()->timestamp,
        ]);

        return redirect()->away(
            $googleAuth->buildFirebaseBridgeUrl($state, route('auth.google.bridge'))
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

        return $this->selesaikanMasuk($request, $result['user'], $result['is_new'], $intent);
    }

    /**
     * Halaman serah-terima satu asal: membaca fragmen `#id_token` & `#state` (yang tidak pernah
     * terkirim ke log server) lalu mengirim POST ber-CSRF ke `firebaseCallback()`.
     */
    public function bridge(): Response
    {
        return response()
            ->view('auth.google-bridge')
            ->header('Cache-Control', 'no-store, private');
    }

    public function firebaseCallback(Request $request, GoogleAuthService $googleAuth): RedirectResponse
    {
        $saved = $request->session()->pull(self::SESSION_KEY);
        $intent = is_array($saved) && ($saved['intent'] ?? null) === 'mobile' ? 'mobile' : 'web';
        $mode = is_array($saved) && ($saved['mode'] ?? null) === 'register' ? 'register' : 'login';

        $providerError = trim((string) $request->input('error', ''));

        if ($providerError !== '') {
            $pesan = $providerError === 'cancelled'
                ? 'Proses masuk dengan Google dibatalkan.'
                : 'Google mengembalikan galat autentikasi. Silakan coba lagi.';

            return $this->gagalKembali($intent, $mode, $pesan);
        }

        if (! is_array($saved) || ($saved['provider'] ?? null) !== 'firebase') {
            return $this->gagalKembali($intent, $mode, 'Sesi autentikasi Google tidak ditemukan atau sudah dipakai. Silakan coba lagi.');
        }

        $createdAt = (int) ($saved['created_at'] ?? 0);

        if ($createdAt <= 0 || (now()->timestamp - $createdAt) > self::STATE_TTL_SECONDS) {
            return $this->gagalKembali($intent, $mode, 'Sesi autentikasi Google sudah kedaluwarsa. Silakan ulangi dari awal.');
        }

        $incomingState = $request->input('state');
        $expectedState = (string) ($saved['state'] ?? '');
        $idToken = $request->input('id_token');

        if (
            ! is_string($incomingState)
            || $expectedState === ''
            || ! hash_equals($expectedState, $incomingState)
            || ! is_string($idToken)
            || trim($idToken) === ''
        ) {
            return $this->gagalKembali($intent, $mode, 'Parameter autentikasi Google tidak cocok. Silakan coba lagi.');
        }

        try {
            $identity = $googleAuth->verifyFirebaseIdToken($idToken);
            $result = $googleAuth->findOrCreateUser($identity);
        } catch (GoogleAuthException $galat) {
            return $this->gagalKembali($intent, $mode, $galat->getMessage());
        }

        return $this->selesaikanMasuk($request, $result['user'], $result['is_new'], $intent);
    }

    private function selesaikanMasuk(Request $request, User $user, bool $isNew, string $intent): RedirectResponse
    {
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

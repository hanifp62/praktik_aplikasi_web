<?php

namespace App\Services\Auth;

use App\Enums\UserRole;
use App\Exceptions\GoogleAuthException;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;

/**
 * Layanan autentikasi Google OAuth 2.0 (Authorization Code + PKCE S256) dan verifikasi
 * kriptografis ID Token OIDC (RS256 terhadap Google JWKS) tanpa dependensi pihak ketiga.
 *
 * Melayani alur Web (`/login`, `/register`), Mobile PWA (`/mobile`), dan API Mobile v1
 * (`/api/v1/mobile/auth/google`) untuk aplikasi Expo React Native di atas satu tabel `users`.
 */
class GoogleAuthService
{
    public const AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';

    public const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';

    public const JWKS_ENDPOINT = 'https://www.googleapis.com/oauth2/v3/certs';

    public const FIREBASE_JWKS_ENDPOINT = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

    private const JWKS_CACHE_KEY = 'google_oidc_jwks_v1';

    private const FIREBASE_JWKS_CACHE_KEY = 'google_firebase_jwks_v1';

    private const ALLOWED_ISSUERS = [
        'https://accounts.google.com',
        'accounts.google.com',
    ];

    public function isDirectOAuthConfigured(): bool
    {
        return filled(config('services.google.client_id'))
            && filled(config('services.google.client_secret'));
    }

    public function isFirebaseBridgeConfigured(): bool
    {
        $projectId = trim((string) config('services.google.firebase_project_id', ''));
        $bridgeUrl = trim((string) config('services.google.firebase_auth_bridge_url', ''));

        return $projectId !== ''
            && $bridgeUrl !== ''
            && str_starts_with($bridgeUrl, 'https://');
    }

    public function isConfigured(): bool
    {
        return $this->isDirectOAuthConfigured() || $this->isFirebaseBridgeConfigured();
    }

    public function isIdTokenConfigured(): bool
    {
        return $this->allowedClientIds() !== []
            || trim((string) config('services.google.firebase_project_id', '')) !== '';
    }

    public function buildFirebaseBridgeUrl(string $state, string $bridgeCallbackUrl): string
    {
        if (! $this->isFirebaseBridgeConfigured()) {
            throw new GoogleAuthException('Jembatan autentikasi Google belum dikonfigurasi pada server ini.');
        }

        $baseUrl = trim((string) config('services.google.firebase_auth_bridge_url'));
        $separator = str_contains($baseUrl, '?') ? '&' : '?';

        return $baseUrl.$separator.http_build_query([
            'action' => 'start',
            'target' => $bridgeCallbackUrl,
            'state' => $state,
        ], '', '&', PHP_QUERY_RFC3986);
    }

    /**
     * @return array<int, string>
     */
    public function allowedClientIds(): array
    {
        $ids = [];
        $utama = trim((string) config('services.google.client_id', ''));

        if ($utama !== '') {
            $ids[] = $utama;
        }

        foreach ((array) config('services.google.mobile_client_ids', []) as $tambahan) {
            $bersih = trim((string) $tambahan);

            if ($bersih !== '') {
                $ids[] = $bersih;
            }
        }

        return array_values(array_unique($ids));
    }

    public function redirectUri(Request $request): string
    {
        $configured = trim((string) config('services.google.redirect', ''));

        if ($configured !== '') {
            return $configured;
        }

        return route('auth.google.callback');
    }

    /**
     * Menghasilkan pasangan PKCE S256 sesuai RFC 7636.
     *
     * @return array{verifier: string, challenge: string}
     */
    public function generatePkcePair(): array
    {
        $verifier = $this->base64UrlEncode(random_bytes(48));
        $challenge = $this->base64UrlEncode(hash('sha256', $verifier, true));

        return [
            'verifier' => $verifier,
            'challenge' => $challenge,
        ];
    }

    public function buildAuthorizationUrl(Request $request, string $state, string $nonce, string $codeChallenge): string
    {
        if (! $this->isDirectOAuthConfigured()) {
            throw new GoogleAuthException('Masuk dengan Google belum dikonfigurasi pada server ini.');
        }

        $params = [
            'client_id' => (string) config('services.google.client_id'),
            'redirect_uri' => $this->redirectUri($request),
            'response_type' => 'code',
            'scope' => 'openid email profile',
            'state' => $state,
            'nonce' => $nonce,
            'code_challenge' => $codeChallenge,
            'code_challenge_method' => 'S256',
            'prompt' => 'select_account',
            'access_type' => 'online',
        ];

        return self::AUTH_ENDPOINT.'?'.http_build_query($params, '', '&', PHP_QUERY_RFC3986);
    }

    /**
     * Menukar authorization code + PKCE verifier dengan ID Token Google secara server-to-server.
     */
    public function exchangeAuthorizationCode(Request $request, string $code, string $codeVerifier): string
    {
        if (! $this->isDirectOAuthConfigured()) {
            throw new GoogleAuthException('Masuk dengan Google belum dikonfigurasi pada server ini.');
        }

        $response = Http::asForm()
            ->acceptJson()
            ->timeout(10)
            ->post(self::TOKEN_ENDPOINT, [
                'grant_type' => 'authorization_code',
                'code' => $code,
                'code_verifier' => $codeVerifier,
                'client_id' => (string) config('services.google.client_id'),
                'client_secret' => (string) config('services.google.client_secret'),
                'redirect_uri' => $this->redirectUri($request),
            ]);

        if (! $response->successful()) {
            throw new GoogleAuthException('Google menolak pertukaran kode autentikasi. Silakan ulangi proses masuk.');
        }

        $idToken = $response->json('id_token');

        if (! is_string($idToken) || trim($idToken) === '') {
            throw new GoogleAuthException('Respons Google tidak memuat token identitas yang valid.');
        }

        return $idToken;
    }

    /**
     * Memverifikasi tanda tangan RS256 dan seluruh klaim wajib ID Token Google OIDC.
     *
     * Untuk Mobile API tanpa nonce (`$expectedNonce === null`), token Firebase Google Sign-In
     * (`iss === https://securetoken.google.com/{project_id}`) otomatis dialihkan ke
     * `verifyFirebaseIdToken()` bila `services.google.firebase_project_id` aktif.
     *
     * @return array{sub: string, email: string, name: string, avatar: ?string}
     */
    public function verifyIdToken(string $idToken, ?string $expectedNonce = null): array
    {
        if (! $this->isIdTokenConfigured()) {
            throw new GoogleAuthException('Verifikasi akun Google belum dikonfigurasi pada server ini.');
        }

        [$headerB64, $payloadB64, $header, $payload, $signature] = $this->parseJwtParts($idToken);

        $firebaseProjectId = trim((string) config('services.google.firebase_project_id', ''));

        if (
            $expectedNonce === null
            && $firebaseProjectId !== ''
            && ($payload['iss'] ?? null) === 'https://securetoken.google.com/'.$firebaseProjectId
        ) {
            return $this->verifyFirebaseIdToken($idToken);
        }

        if ($this->allowedClientIds() === []) {
            throw new GoogleAuthException('Verifikasi akun Google belum dikonfigurasi pada server ini.');
        }

        // Kunci ketat ke RS256: menutup serangan alg=none dan confusion HS256.
        if (($header['alg'] ?? null) !== 'RS256') {
            throw new GoogleAuthException('Algoritma tanda tangan token Google tidak didukung.');
        }

        $kid = $header['kid'] ?? null;

        if (! is_string($kid) || trim($kid) === '') {
            throw new GoogleAuthException('Penanda kunci tanda tangan token Google tidak ditemukan.');
        }

        $pem = $this->resolvePublicKeyPem($kid, self::JWKS_ENDPOINT, self::JWKS_CACHE_KEY);
        $validSignature = openssl_verify("{$headerB64}.{$payloadB64}", $signature, $pem, OPENSSL_ALGO_SHA256);

        if ($validSignature !== 1) {
            throw new GoogleAuthException('Tanda tangan token Google tidak valid.');
        }

        $issuer = $payload['iss'] ?? null;

        if (! is_string($issuer) || ! in_array($issuer, self::ALLOWED_ISSUERS, true)) {
            throw new GoogleAuthException('Penerbit token Google tidak sah.');
        }

        $audience = $payload['aud'] ?? null;

        if (! is_string($audience) || ! in_array($audience, $this->allowedClientIds(), true)) {
            throw new GoogleAuthException('Token Google bukan ditujukan untuk aplikasi Memount.');
        }

        $this->assertTokenTimestamps($payload);

        if ($expectedNonce !== null) {
            $tokenNonce = $payload['nonce'] ?? null;

            if (! is_string($tokenNonce) || ! hash_equals($expectedNonce, $tokenNonce)) {
                throw new GoogleAuthException('Nonce sesi Google tidak cocok. Silakan coba lagi.');
            }
        }

        $sub = trim((string) ($payload['sub'] ?? ''));

        if ($sub === '' || strlen($sub) > 64) {
            throw new GoogleAuthException('Identitas akun Google tidak valid.');
        }

        return $this->extractVerifiedIdentity($payload, $sub);
    }

    /**
     * Memverifikasi tanda tangan RS256 dan klaim Google Sign-In dari Firebase Identity Toolkit ID Token.
     *
     * @return array{sub: string, email: string, name: string, avatar: ?string}
     */
    public function verifyFirebaseIdToken(string $idToken): array
    {
        $projectId = trim((string) config('services.google.firebase_project_id', ''));

        if ($projectId === '') {
            throw new GoogleAuthException('Proyek verifikasi Google belum dikonfigurasi pada server ini.');
        }

        [$headerB64, $payloadB64, $header, $payload, $signature] = $this->parseJwtParts($idToken);

        if (($header['alg'] ?? null) !== 'RS256') {
            throw new GoogleAuthException('Algoritma tanda tangan token Google tidak didukung.');
        }

        $kid = $header['kid'] ?? null;

        if (! is_string($kid) || trim($kid) === '') {
            throw new GoogleAuthException('Penanda kunci tanda tangan token Google tidak ditemukan.');
        }

        $pem = $this->resolvePublicKeyPem($kid, self::FIREBASE_JWKS_ENDPOINT, self::FIREBASE_JWKS_CACHE_KEY);
        $validSignature = openssl_verify("{$headerB64}.{$payloadB64}", $signature, $pem, OPENSSL_ALGO_SHA256);

        if ($validSignature !== 1) {
            throw new GoogleAuthException('Tanda tangan token Google tidak valid.');
        }

        $expectedIssuer = 'https://securetoken.google.com/'.$projectId;

        if (($payload['iss'] ?? null) !== $expectedIssuer) {
            throw new GoogleAuthException('Penerbit token Google tidak sah.');
        }

        if (($payload['aud'] ?? null) !== $projectId) {
            throw new GoogleAuthException('Token Google bukan ditujukan untuk aplikasi Memount.');
        }

        $this->assertTokenTimestamps($payload);

        $authTime = $payload['auth_time'] ?? null;

        if (is_numeric($authTime) && (int) $authTime > (now()->timestamp + 300)) {
            throw new GoogleAuthException('Waktu autentikasi token Google tidak valid.');
        }

        $firebaseClaim = $payload['firebase'] ?? null;

        if (! is_array($firebaseClaim) || ($firebaseClaim['sign_in_provider'] ?? null) !== 'google.com') {
            throw new GoogleAuthException('Token yang diterima bukan berasal dari autentikasi akun Google.');
        }

        $googleIdentities = $firebaseClaim['identities']['google.com'] ?? null;
        $googleSub = is_array($googleIdentities) && isset($googleIdentities[0]) && is_string($googleIdentities[0])
            ? trim($googleIdentities[0])
            : '';

        if ($googleSub === '') {
            $firebaseSub = trim((string) ($payload['sub'] ?? ''));
            $googleSub = $firebaseSub !== '' ? 'fb:'.$firebaseSub : '';
        }

        if ($googleSub === '' || strlen($googleSub) > 64) {
            throw new GoogleAuthException('Identitas akun Google tidak valid.');
        }

        return $this->extractVerifiedIdentity($payload, $googleSub);
    }

    /**
     * @return array{0: string, 1: string, 2: array<string, mixed>, 3: array<string, mixed>, 4: string}
     */
    private function parseJwtParts(string $idToken): array
    {
        $parts = explode('.', trim($idToken));

        if (count($parts) !== 3) {
            throw new GoogleAuthException('Format token Google tidak valid.');
        }

        [$headerB64, $payloadB64, $signatureB64] = $parts;

        $header = json_decode($this->base64UrlDecode($headerB64), true);
        $payload = json_decode($this->base64UrlDecode($payloadB64), true);
        $signature = $this->base64UrlDecode($signatureB64);

        if (! is_array($header) || ! is_array($payload) || $signature === '') {
            throw new GoogleAuthException('Isi token Google tidak dapat dibaca.');
        }

        return [$headerB64, $payloadB64, $header, $payload, $signature];
    }

    /**
     * @param  array<string, mixed>  $payload
     */
    private function assertTokenTimestamps(array $payload): void
    {
        $now = now()->timestamp;
        $exp = $payload['exp'] ?? null;
        $iat = $payload['iat'] ?? null;

        if (! is_numeric($exp) || (int) $exp <= ($now - 60)) {
            throw new GoogleAuthException('Token Google sudah kedaluwarsa. Silakan ulangi proses masuk.');
        }

        if (is_numeric($iat) && (int) $iat > ($now + 300)) {
            throw new GoogleAuthException('Waktu terbit token Google tidak valid.');
        }
    }

    /**
     * @param  array<string, mixed>  $payload
     * @return array{sub: string, email: string, name: string, avatar: ?string}
     */
    private function extractVerifiedIdentity(array $payload, string $sub): array
    {
        $emailVerified = $payload['email_verified'] ?? false;

        if ($emailVerified !== true && $emailVerified !== 'true') {
            throw new GoogleAuthException('Email pada akun Google Anda belum terverifikasi oleh Google.');
        }

        $email = mb_strtolower(trim((string) ($payload['email'] ?? '')));

        if ($email === '' || filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
            throw new GoogleAuthException('Alamat email akun Google tidak valid.');
        }

        $name = trim((string) ($payload['name'] ?? ''));

        if ($name === '') {
            $name = strstr($email, '@', true) ?: 'Pendaki Memount';
        }

        $avatar = null;
        $rawPicture = $payload['picture'] ?? null;

        if (is_string($rawPicture) && str_starts_with($rawPicture, 'https://') && strlen($rawPicture) <= 500) {
            $avatar = $rawPicture;
        }

        return [
            'sub' => $sub,
            'email' => $email,
            'name' => mb_substr($name, 0, 255),
            'avatar' => $avatar,
        ];
    }

    /**
     * Menemukan atau membuat akun pengguna lokal berdasarkan identitas Google yang terverifikasi.
     *
     * @param  array{sub: string, email: string, name: string, avatar: ?string}  $identity
     * @return array{user: User, is_new: bool}
     */
    public function findOrCreateUser(array $identity): array
    {
        return DB::transaction(function () use ($identity): array {
            $byGoogleId = User::query()
                ->where('google_id', $identity['sub'])
                ->first();

            if ($byGoogleId !== null) {
                $updates = [];

                if ($identity['avatar'] !== null && $byGoogleId->google_avatar_url !== $identity['avatar']) {
                    $updates['google_avatar_url'] = $identity['avatar'];
                }

                if ($byGoogleId->email_verified_at === null) {
                    $updates['email_verified_at'] = now();
                }

                if ($updates !== []) {
                    $byGoogleId->forceFill($updates)->save();
                }

                return ['user' => $byGoogleId, 'is_new' => false];
            }

            $byEmail = User::query()
                ->whereRaw('lower(email) = ?', [$identity['email']])
                ->first();

            if ($byEmail !== null) {
                if ($byEmail->google_id !== null && ! hash_equals($byEmail->google_id, $identity['sub'])) {
                    throw new GoogleAuthException('Email ini sudah terhubung dengan akun Google yang berbeda.');
                }

                $byEmail->forceFill([
                    'google_id' => $identity['sub'],
                    'google_avatar_url' => $identity['avatar'] ?? $byEmail->google_avatar_url,
                    'email_verified_at' => $byEmail->email_verified_at ?? now(),
                ])->save();

                return ['user' => $byEmail, 'is_new' => false];
            }

            $user = new User;
            $user->forceFill([
                'name' => $identity['name'],
                'email' => $identity['email'],
                'password' => Hash::make(bin2hex(random_bytes(32))),
                'has_manual_password' => false,
                'google_id' => $identity['sub'],
                'google_avatar_url' => $identity['avatar'],
                'email_verified_at' => now(),
                'role' => UserRole::HIKER->value,
            ]);
            $user->save();

            event(new Registered($user));

            return ['user' => $user, 'is_new' => true];
        });
    }

    private function resolvePublicKeyPem(string $kid, string $jwksEndpoint, string $cacheKey): string
    {
        $jwks = $this->getJwks(false, $jwksEndpoint, $cacheKey);
        $jwk = $this->findJwkByKid($jwks, $kid);

        if ($jwk === null) {
            // Rotasi kunci Google: muat ulang JWKS sekali bila kid belum ada di cache.
            $jwks = $this->getJwks(true, $jwksEndpoint, $cacheKey);
            $jwk = $this->findJwkByKid($jwks, $kid);
        }

        if ($jwk === null || ! isset($jwk['n'], $jwk['e']) || ! is_string($jwk['n']) || ! is_string($jwk['e'])) {
            throw new GoogleAuthException('Kunci publik Google untuk verifikasi token tidak ditemukan.');
        }

        return $this->jwkToPem($jwk['n'], $jwk['e']);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function getJwks(bool $forceRefresh, string $jwksEndpoint, string $cacheKey): array
    {
        if (! $forceRefresh) {
            $cached = Cache::get($cacheKey);

            if (is_array($cached) && $cached !== []) {
                return $cached;
            }
        }

        $response = Http::acceptJson()
            ->timeout(8)
            ->get($jwksEndpoint);

        if (! $response->successful()) {
            throw new GoogleAuthException('Gagal mengambil kunci verifikasi Google. Coba beberapa saat lagi.');
        }

        $keys = $response->json('keys');

        if (! is_array($keys) || $keys === []) {
            throw new GoogleAuthException('Daftar kunci publik Google kosong.');
        }

        Cache::put($cacheKey, $keys, now()->addHours(6));

        return $keys;
    }

    /**
     * @param  array<int, array<string, mixed>>  $keys
     * @return array<string, mixed>|null
     */
    private function findJwkByKid(array $keys, string $kid): ?array
    {
        foreach ($keys as $key) {
            if (($key['kid'] ?? null) === $kid && ($key['kty'] ?? null) === 'RSA') {
                return $key;
            }
        }

        return null;
    }

    /**
     * Mengonversi RSA JWK (`n`, `e`) ke SubjectPublicKeyInfo PEM (RFC 7517 / RFC 8017).
     */
    private function jwkToPem(string $nBase64Url, string $eBase64Url): string
    {
        $modulus = $this->base64UrlDecode($nBase64Url);
        $exponent = $this->base64UrlDecode($eBase64Url);

        if ($modulus === '' || $exponent === '') {
            throw new GoogleAuthException('Kunci publik RSA Google tidak valid.');
        }

        $rsaPublicKey = $this->derSequence(
            $this->derUnsignedInteger($modulus).$this->derUnsignedInteger($exponent)
        );

        // AlgorithmIdentifier untuk rsaEncryption (OID 1.2.840.113549.1.1.1 + NULL)
        $rsaOidSequence = "\x30\x0d\x06\x09\x2a\x86\x48\x86\xf7\x0d\x01\x01\x01\x05\x00";
        $bitString = "\x03".$this->derLength(strlen($rsaPublicKey) + 1)."\x00".$rsaPublicKey;
        $spki = $this->derSequence($rsaOidSequence.$bitString);

        return "-----BEGIN PUBLIC KEY-----\n"
            .chunk_split(base64_encode($spki), 64, "\n")
            ."-----END PUBLIC KEY-----\n";
    }

    private function derUnsignedInteger(string $bytes): string
    {
        $trimmed = ltrim($bytes, "\x00");

        if ($trimmed === '') {
            $trimmed = "\x00";
        } elseif ((ord($trimmed[0]) & 0x80) !== 0) {
            $trimmed = "\x00".$trimmed;
        }

        return "\x02".$this->derLength(strlen($trimmed)).$trimmed;
    }

    private function derSequence(string $content): string
    {
        return "\x30".$this->derLength(strlen($content)).$content;
    }

    private function derLength(int $length): string
    {
        if ($length < 0x80) {
            return chr($length);
        }

        $temp = ltrim(pack('N', $length), "\x00");

        return chr(0x80 | strlen($temp)).$temp;
    }

    private function base64UrlEncode(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private function base64UrlDecode(string $data): string
    {
        $remainder = strlen($data) % 4;

        if ($remainder > 0) {
            $data .= str_repeat('=', 4 - $remainder);
        }

        $decoded = base64_decode(strtr($data, '-_', '+/'), true);

        return $decoded === false ? '' : $decoded;
    }
}

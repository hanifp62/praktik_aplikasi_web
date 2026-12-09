<?php

namespace Tests\Feature\Auth;

use App\Enums\UserRole;
use App\Models\MobileApiToken;
use App\Models\Profile;
use App\Models\User;
use App\Services\Auth\GoogleAuthService;
use Illuminate\Auth\Events\Registered;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Http;
use Inertia\Testing\AssertableInertia;
use OpenSSLAsymmetricKey;
use Tests\TestCase;

class GoogleAuthTest extends TestCase
{
    use RefreshDatabase;

    private const CLIENT_ID = '1234567890-web.apps.googleusercontent.com';

    private const MOBILE_CLIENT_ID = '1234567890-android.apps.googleusercontent.com';

    private const CLIENT_SECRET = 'contoh-rahasia-uji-bukan-kredensial';

    protected function setUp(): void
    {
        parent::setUp();
        Cache::forget('google_oidc_jwks_v1');
    }

    public function test_unconfigured_google_redirect_returns_honest_feedback_without_server_error(): void
    {
        config([
            'services.google.client_id' => null,
            'services.google.client_secret' => null,
        ]);

        $this->get('/auth/google/redirect?intent=web&mode=login')
            ->assertRedirect('/login')
            ->assertSessionHasErrors('google');

        $this->get('/auth/google/redirect?intent=web&mode=register')
            ->assertRedirect('/register')
            ->assertSessionHasErrors('google');

        $this->get('/auth/google/redirect?intent=mobile&mode=login')
            ->assertRedirect('/mobile')
            ->assertSessionHasErrors('google');
    }

    public function test_google_redirect_builds_pkce_s256_url_and_stores_state_and_nonce_in_session(): void
    {
        $this->configureGoogle();

        $response = $this->get('/auth/google/redirect?intent=web&mode=register&redirect_uri=https://evil.example/steal');

        $location = (string) $response->headers->get('Location');
        $response->assertRedirect();
        $this->assertStringStartsWith(GoogleAuthService::AUTH_ENDPOINT.'?', $location);

        parse_str((string) parse_url($location, PHP_URL_QUERY), $query);
        $oauthSession = session('google_oauth_state');

        $this->assertIsArray($oauthSession);
        $this->assertSame(self::CLIENT_ID, $query['client_id'] ?? null);
        $this->assertSame('code', $query['response_type'] ?? null);
        $this->assertSame('S256', $query['code_challenge_method'] ?? null);
        $this->assertSame('openid email profile', $query['scope'] ?? null);
        $this->assertSame(route('auth.google.callback'), $query['redirect_uri'] ?? null);
        $this->assertSame($oauthSession['state'], $query['state'] ?? null);
        $this->assertSame($oauthSession['nonce'], $query['nonce'] ?? null);
        $expectedChallenge = rtrim(strtr(base64_encode(hash('sha256', $oauthSession['verifier'], true)), '+/', '-_'), '=');
        $this->assertSame($expectedChallenge, $query['code_challenge'] ?? null);
    }

    public function test_web_google_callback_registers_new_hiker_and_redirects_to_onboarding(): void
    {
        $this->configureGoogle();
        Event::fake([Registered::class]);

        $keypair = $this->generateRsaKeypair('kid-web-1');
        $redirect = $this->get('/auth/google/redirect?intent=web&mode=register');
        $redirect->assertRedirect();

        $oauthSession = session('google_oauth_state');
        $idToken = $this->signIdToken($keypair['private'], 'kid-web-1', [
            'iss' => 'https://accounts.google.com',
            'aud' => self::CLIENT_ID,
            'sub' => 'google-sub-001',
            'email' => 'Nadia.Pendaki@Gmail.com',
            'email_verified' => true,
            'name' => 'Nadia Kusuma',
            'picture' => 'https://lh3.googleusercontent.com/a/nadia-avatar',
            'nonce' => $oauthSession['nonce'],
            'iat' => now()->timestamp - 10,
            'exp' => now()->timestamp + 3600,
        ]);

        Http::fake([
            GoogleAuthService::TOKEN_ENDPOINT => Http::response(['id_token' => $idToken], 200),
            GoogleAuthService::JWKS_ENDPOINT => Http::response(['keys' => [$keypair['jwk']]], 200),
        ]);

        $callback = $this->get('/auth/google/callback?'.http_build_query([
            'state' => $oauthSession['state'],
            'code' => 'kode-otorisasi-sah',
        ]));

        $callback->assertRedirect('/onboarding');
        $this->assertAuthenticated();
        $this->assertNull(session('google_oauth_state'));

        $user = User::query()->where('email', 'nadia.pendaki@gmail.com')->firstOrFail();
        $this->assertSame('Nadia Kusuma', $user->name);
        $this->assertSame('google-sub-001', $user->google_id);
        $this->assertSame('https://lh3.googleusercontent.com/a/nadia-avatar', $user->google_avatar_url);
        $this->assertNotNull($user->email_verified_at);
        $this->assertSame(UserRole::HIKER, $user->role);
        Event::assertDispatched(Registered::class);

        Http::assertSent(fn ($req) => $req->url() === GoogleAuthService::TOKEN_ENDPOINT
            && $req['code'] === 'kode-otorisasi-sah'
            && $req['code_verifier'] === $oauthSession['verifier']);
    }

    public function test_web_google_callback_links_existing_email_user_and_redirects_completed_profile_to_dashboard(): void
    {
        $this->configureGoogle();
        $existing = User::factory()->create([
            'email' => 'dimas@contoh.id',
            'email_verified_at' => null,
        ]);
        Profile::factory()->for($existing)->create(['completed_at' => now()]);

        $keypair = $this->generateRsaKeypair('kid-link-1');
        $this->get('/auth/google/redirect?intent=web&mode=login')->assertRedirect();
        $oauthSession = session('google_oauth_state');

        $idToken = $this->signIdToken($keypair['private'], 'kid-link-1', [
            'iss' => 'https://accounts.google.com',
            'aud' => self::CLIENT_ID,
            'sub' => 'google-sub-dimas',
            'email' => 'dimas@contoh.id',
            'email_verified' => true,
            'name' => 'Dimas Google',
            'nonce' => $oauthSession['nonce'],
            'iat' => now()->timestamp - 5,
            'exp' => now()->timestamp + 3600,
        ]);

        Http::fake([
            GoogleAuthService::TOKEN_ENDPOINT => Http::response(['id_token' => $idToken], 200),
            GoogleAuthService::JWKS_ENDPOINT => Http::response(['keys' => [$keypair['jwk']]], 200),
        ]);

        $this->get('/auth/google/callback?'.http_build_query([
            'state' => $oauthSession['state'],
            'code' => 'kode-dimas',
        ]))->assertRedirect('/dashboard');

        $this->assertAuthenticatedAs($existing->fresh());
        $this->assertSame('google-sub-dimas', $existing->fresh()->google_id);
        $this->assertNotNull($existing->fresh()->email_verified_at);
        $this->assertSame(1, User::query()->where('email', 'dimas@contoh.id')->count());
    }

    public function test_mobile_pwa_google_callback_issues_bearer_token_in_session_without_url_leak(): void
    {
        $this->configureGoogle();

        $keypair = $this->generateRsaKeypair('kid-pwa-1');
        $this->get('/auth/google/redirect?intent=mobile&mode=login')->assertRedirect();
        $oauthSession = session('google_oauth_state');

        $idToken = $this->signIdToken($keypair['private'], 'kid-pwa-1', [
            'iss' => 'https://accounts.google.com',
            'aud' => self::CLIENT_ID,
            'sub' => 'google-sub-mobile-pwa',
            'email' => 'sinta.mobile@gmail.com',
            'email_verified' => true,
            'name' => 'Sinta Mobile',
            'nonce' => $oauthSession['nonce'],
            'iat' => now()->timestamp - 5,
            'exp' => now()->timestamp + 3600,
        ]);

        Http::fake([
            GoogleAuthService::TOKEN_ENDPOINT => Http::response(['id_token' => $idToken], 200),
            GoogleAuthService::JWKS_ENDPOINT => Http::response(['keys' => [$keypair['jwk']]], 200),
        ]);

        $callback = $this->get('/auth/google/callback?'.http_build_query([
            'state' => $oauthSession['state'],
            'code' => 'kode-pwa',
        ]));

        $callback->assertRedirect('/mobile');
        $this->assertStringNotContainsString('mm_', (string) $callback->headers->get('Location'));
        $this->assertAuthenticated();

        $user = User::query()->where('email', 'sinta.mobile@gmail.com')->firstOrFail();
        $this->assertSame(1, MobileApiToken::query()->where('user_id', $user->id)->where('platform', 'pwa')->count());

        $this->get('/mobile')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Mobile/App')
                ->where('mobileToken', fn (?string $token) => is_string($token) && str_starts_with($token, 'mm_')));
    }

    public function test_google_callback_rejects_csrf_state_mismatch_replay_and_user_cancellation(): void
    {
        $this->configureGoogle();

        $this->get('/auth/google/redirect?intent=web&mode=login')->assertRedirect();

        // State salah ditolak sekaligus menghanguskan state sesi (tahan replay).
        $this->get('/auth/google/callback?state=salah&code=abc')
            ->assertRedirect('/login')
            ->assertSessionHasErrors('google');
        $this->assertGuest();

        // Pembatalan dari Google mengembalikan pesan jelas.
        $this->get('/auth/google/redirect?intent=mobile&mode=login')->assertRedirect();
        $this->get('/auth/google/callback?error=access_denied')
            ->assertRedirect('/mobile')
            ->assertSessionHasErrors('google');
        $this->assertGuest();
    }

    public function test_google_id_token_verification_rejects_forged_expired_wrong_aud_alg_none_and_unverified_email(): void
    {
        $this->configureGoogle();
        $keypair = $this->generateRsaKeypair('kid-sec-1');
        $otherKeypair = $this->generateRsaKeypair('kid-sec-1');

        Http::fake([
            GoogleAuthService::JWKS_ENDPOINT => Http::response(['keys' => [$keypair['jwk']]], 200),
        ]);

        $baseClaims = [
            'iss' => 'https://accounts.google.com',
            'aud' => self::CLIENT_ID,
            'sub' => 'google-sub-sec',
            'email' => 'uji.keamanan@gmail.com',
            'email_verified' => true,
            'name' => 'Uji Keamanan',
            'iat' => now()->timestamp - 10,
            'exp' => now()->timestamp + 3600,
        ];

        // 1. Tanda tangan dipalsukan dengan kunci RSA lain.
        $forged = $this->signIdToken($otherKeypair['private'], 'kid-sec-1', $baseClaims);
        $this->postJson('/api/v1/mobile/auth/google', ['id_token' => $forged])->assertStatus(422);

        // 2. Serangan alg=none.
        $algNone = $this->b64url((string) json_encode(['alg' => 'none', 'typ' => 'JWT', 'kid' => 'kid-sec-1']))
            .'.'.$this->b64url((string) json_encode($baseClaims))
            .'.'.$this->b64url('palsu');
        $this->postJson('/api/v1/mobile/auth/google', ['id_token' => $algNone])->assertStatus(422);

        // 3. Audience aplikasi lain.
        $wrongAud = $this->signIdToken($keypair['private'], 'kid-sec-1', [...$baseClaims, 'aud' => 'other-app.apps.googleusercontent.com']);
        $this->postJson('/api/v1/mobile/auth/google', ['id_token' => $wrongAud])->assertStatus(422);

        // 4. Token kedaluwarsa.
        $expired = $this->signIdToken($keypair['private'], 'kid-sec-1', [...$baseClaims, 'exp' => now()->timestamp - 600]);
        $this->postJson('/api/v1/mobile/auth/google', ['id_token' => $expired])->assertStatus(422);

        // 5. Email belum diverifikasi Google.
        $unverified = $this->signIdToken($keypair['private'], 'kid-sec-1', [...$baseClaims, 'email_verified' => false]);
        $this->postJson('/api/v1/mobile/auth/google', ['id_token' => $unverified])->assertStatus(422);

        // 6. Nonce tidak cocok.
        $wrongNonce = $this->signIdToken($keypair['private'], 'kid-sec-1', [...$baseClaims, 'nonce' => 'nonce-a']);
        $this->postJson('/api/v1/mobile/auth/google', ['id_token' => $wrongNonce, 'nonce' => 'nonce-b'])->assertStatus(422);

        $this->assertSame(0, User::query()->where('email', 'uji.keamanan@gmail.com')->count());
    }

    public function test_google_auth_prevents_account_takeover_when_email_is_bound_to_another_google_sub(): void
    {
        $this->configureGoogle();
        $victim = User::factory()->create(['email' => 'korban@gmail.com']);
        $victim->forceFill(['google_id' => 'google-sub-asli'])->save();

        $keypair = $this->generateRsaKeypair('kid-takeover');
        Http::fake([
            GoogleAuthService::JWKS_ENDPOINT => Http::response(['keys' => [$keypair['jwk']]], 200),
        ]);

        $token = $this->signIdToken($keypair['private'], 'kid-takeover', [
            'iss' => 'https://accounts.google.com',
            'aud' => self::CLIENT_ID,
            'sub' => 'google-sub-penyerang',
            'email' => 'korban@gmail.com',
            'email_verified' => true,
            'name' => 'Penyerang',
            'iat' => now()->timestamp - 10,
            'exp' => now()->timestamp + 3600,
        ]);

        $this->postJson('/api/v1/mobile/auth/google', ['id_token' => $token])
            ->assertStatus(422);

        $this->assertSame('google-sub-asli', $victim->fresh()->google_id);
    }

    public function test_mobile_api_google_endpoint_accepts_verified_mobile_client_id_token_and_refreshes_rotated_jwks(): void
    {
        $this->configureGoogle();
        $oldKey = $this->generateRsaKeypair('kid-lama');
        $newKey = $this->generateRsaKeypair('kid-baru');

        Cache::put('google_oidc_jwks_v1', [$oldKey['jwk']], now()->addHour());

        Http::fake([
            GoogleAuthService::JWKS_ENDPOINT => Http::response(['keys' => [$newKey['jwk']]], 200),
        ]);

        $idToken = $this->signIdToken($newKey['private'], 'kid-baru', [
            'iss' => 'https://accounts.google.com',
            'aud' => self::MOBILE_CLIENT_ID,
            'sub' => 'google-sub-expo-1',
            'email' => 'raka.expo@gmail.com',
            'email_verified' => true,
            'name' => 'Raka Expo',
            'nonce' => 'nonce-expo-1',
            'iat' => now()->timestamp - 5,
            'exp' => now()->timestamp + 3600,
        ]);

        $first = $this->postJson('/api/v1/mobile/auth/google', [
            'id_token' => $idToken,
            'nonce' => 'nonce-expo-1',
            'device_name' => 'Pixel 9 Native',
            'platform' => 'android',
        ]);

        $first->assertCreated()
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('is_new_user', true)
            ->assertJsonPath('user.email', 'raka.expo@gmail.com')
            ->assertJsonPath('user.has_google', true)
            ->assertJsonPath('device.platform', 'android');

        $bearer = (string) $first->json('token');
        $this->withToken($bearer)
            ->getJson('/api/v1/mobile/me')
            ->assertOk()
            ->assertJsonPath('user.email', 'raka.expo@gmail.com');

        $second = $this->postJson('/api/v1/mobile/auth/google', [
            'id_token' => $idToken,
            'nonce' => 'nonce-expo-1',
            'platform' => 'android',
        ]);

        $second->assertOk()->assertJsonPath('is_new_user', false);
        $this->assertSame(1, User::query()->where('email', 'raka.expo@gmail.com')->count());
    }

    public function test_mobile_api_google_returns_503_when_not_configured(): void
    {
        config([
            'services.google.client_id' => null,
            'services.google.client_secret' => null,
            'services.google.mobile_client_ids' => [],
        ]);

        $this->postJson('/api/v1/mobile/auth/google', ['id_token' => 'token-apa-saja'])
            ->assertStatus(503);
    }

    private function configureGoogle(): void
    {
        config([
            'services.google.client_id' => self::CLIENT_ID,
            'services.google.client_secret' => self::CLIENT_SECRET,
            'services.google.redirect' => null,
            'services.google.mobile_client_ids' => [self::MOBILE_CLIENT_ID],
        ]);
    }

    /**
     * @return array{private: OpenSSLAsymmetricKey, jwk: array<string, string>}
     */
    private function generateRsaKeypair(string $kid): array
    {
        $private = openssl_pkey_new([
            'private_key_bits' => 2048,
            'private_key_type' => OPENSSL_KEYTYPE_RSA,
        ]);
        $this->assertNotFalse($private);

        $details = openssl_pkey_get_details($private);
        $this->assertIsArray($details);

        return [
            'private' => $private,
            'jwk' => [
                'kty' => 'RSA',
                'alg' => 'RS256',
                'use' => 'sig',
                'kid' => $kid,
                'n' => $this->b64url($details['rsa']['n']),
                'e' => $this->b64url($details['rsa']['e']),
            ],
        ];
    }

    /**
     * @param  array<string, mixed>  $claims
     */
    private function signIdToken(OpenSSLAsymmetricKey $privateKey, string $kid, array $claims): string
    {
        $header = $this->b64url((string) json_encode(['alg' => 'RS256', 'typ' => 'JWT', 'kid' => $kid]));
        $payload = $this->b64url((string) json_encode($claims));
        $signingInput = "{$header}.{$payload}";

        $signature = '';
        $ok = openssl_sign($signingInput, $signature, $privateKey, OPENSSL_ALGO_SHA256);
        $this->assertTrue($ok);

        return "{$signingInput}.".$this->b64url($signature);
    }

    private function b64url(string $bytes): string
    {
        return rtrim(strtr(base64_encode($bytes), '+/', '-_'), '=');
    }
}

<?php

namespace Tests\Feature;

use App\Http\Controllers\Auth\MfaChallengeController;
use App\Models\MobileApiToken;
use App\Models\User;
use App\Notifications\AccountSecurityOtpNotification;
use App\Services\Auth\AccountSecurityService;
use App\Services\Auth\TotpService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AccountSecurityMfaOtpTest extends TestCase
{
    use RefreshDatabase;

    public function test_changing_email_without_password_or_otp_is_refused(): void
    {
        $user = User::factory()->create(['email' => 'awal@contoh.id']);

        $this->actingAs($user)
            ->from('/profile')
            ->patch(route('profile.update'), [
                'name' => $user->name,
                'email' => 'baru@contoh.id',
            ])
            ->assertSessionHasErrors('current_password');

        $this->assertSame('awal@contoh.id', $user->fresh()->email);
    }

    public function test_changing_email_with_single_use_email_otp_succeeds_and_blocks_replay(): void
    {
        Notification::fake();
        $user = User::factory()->create(['email' => 'awal@contoh.id']);
        $user->forceFill(['has_manual_password' => false])->save();

        $this->actingAs($user)
            ->post(route('profile.security.otp'), [
                'purpose' => AccountSecurityService::PURPOSE_EMAIL_CHANGE_OTP,
                'target_value' => 'baru@contoh.id',
            ])
            ->assertRedirect(route('profile'));

        $kode = null;
        Notification::assertSentTo($user, AccountSecurityOtpNotification::class, function (AccountSecurityOtpNotification $n) use (&$kode): bool {
            $kode = $n->code;

            return $n->purpose === AccountSecurityService::PURPOSE_EMAIL_CHANGE_OTP && strlen($n->code) === 6;
        });

        $this->assertNotNull($kode);

        // OTP untuk target berbeda ditolak.
        $this->actingAs($user)
            ->patch(route('profile.update'), [
                'name' => $user->name,
                'email' => 'lain@contoh.id',
                'verification_mode' => 'otp',
                'otp_code' => $kode,
            ])
            ->assertSessionHasErrors('otp_code');

        // OTP untuk target yang benar berhasil dan langsung dikonsumsi.
        $this->actingAs($user)
            ->patch(route('profile.update'), [
                'name' => 'Nama Baru',
                'email' => 'baru@contoh.id',
                'verification_mode' => 'otp',
                'otp_code' => $kode,
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('profile'));

        $user->refresh();
        $this->assertSame('baru@contoh.id', $user->email);
        $this->assertNull($user->email_verified_at);

        // Memakai ulang OTP yang sama ditolak.
        $this->actingAs($user)
            ->patch(route('profile.update'), [
                'name' => 'Nama Baru',
                'email' => 'ketiga@contoh.id',
                'verification_mode' => 'otp',
                'otp_code' => $kode,
            ])
            ->assertSessionHasErrors('otp_code');
    }

    public function test_password_can_be_updated_using_email_otp_when_old_password_is_forgotten_or_google_account(): void
    {
        Notification::fake();
        $user = User::factory()->create(['email' => 'google-user@contoh.id']);
        $user->forceFill(['has_manual_password' => false, 'google_id' => 'g-123456'])->save();
        $token = MobileApiToken::issueFor($user, 'Ponsel Uji', 'android')['token'];

        $this->actingAs($user)
            ->post(route('profile.security.otp'), [
                'purpose' => AccountSecurityService::PURPOSE_PASSWORD_OTP,
            ])
            ->assertRedirect(route('profile'));

        $kode = null;
        Notification::assertSentTo($user, AccountSecurityOtpNotification::class, function (AccountSecurityOtpNotification $n) use (&$kode): bool {
            $kode = $n->code;

            return $n->purpose === AccountSecurityService::PURPOSE_PASSWORD_OTP;
        });

        $this->actingAs($user)
            ->put(route('profile.password'), [
                'verification_mode' => 'otp',
                'otp_code' => $kode,
                'password' => 'SandiBaruKuat#2026',
                'password_confirmation' => 'SandiBaruKuat#2026',
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('profile'));

        $user->refresh();
        $this->assertTrue(Hash::check('SandiBaruKuat#2026', $user->password));
        $this->assertTrue($user->has_manual_password);
        $this->assertNotNull($token->fresh()->revoked_at);
    }

    public function test_otp_is_invalidated_after_five_wrong_attempts(): void
    {
        Notification::fake();
        $user = User::factory()->create();
        $service = app(AccountSecurityService::class);
        $service->issueEmailOtp($user, AccountSecurityService::PURPOSE_PASSWORD_OTP);

        $kode = null;
        Notification::assertSentTo($user, AccountSecurityOtpNotification::class, function (AccountSecurityOtpNotification $n) use (&$kode): bool {
            $kode = $n->code;

            return true;
        });

        $salah = $kode === '000000' ? '111111' : '000000';

        for ($i = 0; $i < 5; $i++) {
            $this->assertFalse($service->consumeEmailOtp($user, AccountSecurityService::PURPOSE_PASSWORD_OTP, $salah));
        }

        // Kode asli pun sudah hangus setelah 5 kali gagal.
        $this->assertFalse($service->consumeEmailOtp($user, AccountSecurityService::PURPOSE_PASSWORD_OTP, (string) $kode));
    }

    public function test_phone_number_update_normalizes_indonesian_format_and_requires_step_up(): void
    {
        $user = User::factory()->create();

        // Tanpa konfirmasi sandi ditolak.
        $this->actingAs($user)
            ->put(route('profile.security.phone'), [
                'phone' => '081234567890',
                'verification_mode' => 'password',
                'current_password' => 'salah',
            ])
            ->assertSessionHasErrors('current_password');

        $this->assertNull($user->fresh()->phone);

        // Dengan konfirmasi sandi benar -> tersimpan dalam format +62.
        $this->actingAs($user)
            ->put(route('profile.security.phone'), [
                'phone' => '0812-3456-7890',
                'verification_mode' => 'password',
                'current_password' => 'password',
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('profile'));

        $this->assertSame('+6281234567890', $user->fresh()->phone);
        $this->assertNotNull($user->fresh()->phone_verified_at);
    }

    public function test_totp_mfa_lifecycle_enforces_login_challenge_and_single_use_recovery_codes(): void
    {
        $user = User::factory()->create(['email' => 'mfa-totp@contoh.id']);
        $totp = app(TotpService::class);

        // 1. Mulai penyiapan TOTP
        $this->actingAs($user)
            ->post(route('profile.security.mfa.setup'), ['method' => 'totp'])
            ->assertRedirect(route('profile'));

        $secret = session('mfa_setup_secret');
        $this->assertIsString($secret);
        $kodeTotp = $totp->codeAt($secret, now()->timestamp);

        // 2. Aktifkan TOTP dengan konfirmasi sandi + kode TOTP
        $responAktif = $this->actingAs($user)
            ->post(route('profile.security.mfa.enable'), [
                'method' => 'totp',
                'mfa_code' => $kodeTotp,
                'verification_mode' => 'password',
                'current_password' => 'password',
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('profile'));

        $kodePemulihan = $responAktif->getSession()->get('mfa_recovery_codes_once');
        $this->assertIsArray($kodePemulihan);
        $this->assertCount(8, $kodePemulihan);

        $user->refresh();
        $this->assertTrue($user->hasMfaEnabled());
        $this->assertSame('totp', $user->mfa_method);

        // 3. Keluar lalu masuk kembali -> sesi WAJIB ditahan di tantangan MFA
        $this->post(route('logout'));
        $this->assertGuest();

        $this->post(route('login.store'), [
            'email' => $user->email,
            'password' => 'password',
        ])->assertRedirect(route('mfa.challenge'));

        // Pengguna belum boleh dianggap terautentikasi sebelum lolos MFA!
        $this->assertGuest();
        $this->assertSame($user->id, session(MfaChallengeController::SESSION_USER_ID));

        // 4. Kode salah ditolak
        $this->post(route('mfa.verify'), ['code' => '000001'])
            ->assertSessionHasErrors('code');
        $this->assertGuest();

        // 5. Kode pemulihan sekali pakai meloloskan login dan langsung terpakai
        $kodePakai = $kodePemulihan[0];
        $this->post(route('mfa.verify'), ['code' => $kodePakai])
            ->assertSessionHasNoErrors();
        $this->assertAuthenticatedAs($user);
        $this->assertCount(7, $user->fresh()->mfa_recovery_codes);

        // 6. Kode pemulihan yang sama tidak bisa dipakai ulang untuk menonaktifkan MFA
        $this->actingAs($user)
            ->post(route('profile.security.mfa.disable'), [
                'verification_mode' => 'password',
                'current_password' => 'password',
                'mfa_code' => $kodePakai,
            ])
            ->assertSessionHasErrors('mfa_code');
        $this->assertTrue($user->fresh()->hasMfaEnabled());

        // 7. Menonaktifkan MFA dengan kode TOTP aktif berhasil
        $this->actingAs($user)
            ->post(route('profile.security.mfa.disable'), [
                'verification_mode' => 'password',
                'current_password' => 'password',
                'mfa_code' => $totp->codeAt($secret, now()->timestamp),
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('profile'));
        $this->assertFalse($user->fresh()->hasMfaEnabled());
    }

    public function test_email_otp_mfa_enforces_login_challenge_and_allows_resend(): void
    {
        Notification::fake();
        $user = User::factory()->create(['email' => 'mfa-email@contoh.id']);

        $this->actingAs($user)
            ->post(route('profile.security.mfa.setup'), ['method' => 'email'])
            ->assertRedirect(route('profile'));

        $kodeAktivasi = null;
        Notification::assertSentTo($user, AccountSecurityOtpNotification::class, function (AccountSecurityOtpNotification $n) use (&$kodeAktivasi): bool {
            if ($n->purpose === AccountSecurityService::PURPOSE_MFA_SETUP_OTP) {
                $kodeAktivasi = $n->code;

                return true;
            }

            return false;
        });

        $this->actingAs($user)
            ->post(route('profile.security.mfa.enable'), [
                'method' => 'email',
                'mfa_code' => $kodeAktivasi,
                'verification_mode' => 'password',
                'current_password' => 'password',
            ])
            ->assertSessionHasNoErrors();

        $this->assertTrue($user->fresh()->hasMfaEnabled());
        $this->assertSame('email', $user->fresh()->mfa_method);

        $this->post(route('logout'));
        $this->post(route('login.store'), ['email' => $user->email, 'password' => 'password'])
            ->assertRedirect(route('mfa.challenge'));

        $this->assertGuest();

        $kodeLogin = null;
        Notification::assertSentTo($user, AccountSecurityOtpNotification::class, function (AccountSecurityOtpNotification $n) use (&$kodeLogin): bool {
            if ($n->purpose === AccountSecurityService::PURPOSE_MFA_LOGIN_OTP) {
                $kodeLogin = $n->code;

                return true;
            }

            return false;
        });

        $this->assertNotNull($kodeLogin);

        $this->post(route('mfa.verify'), ['code' => $kodeLogin])
            ->assertSessionHasNoErrors();
        $this->assertAuthenticatedAs($user);
    }
}

<?php

namespace App\Services\Auth;

use App\Models\AccountSecurityCode;
use App\Models\User;
use App\Notifications\AccountSecurityOtpNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;

/**
 * Orkestrasi verifikasi keamanan bertingkat (step-up verification), kode OTP email 6 digit
 * sekali pakai dengan kunci baris atomik, verifikasi MFA (TOTP + Email OTP + kode pemulihan),
 * dan pencabutan sesi perangkat lain saat kata sandi diganti.
 */
final class AccountSecurityService
{
    public const PURPOSE_PASSWORD_OTP = 'password_otp';

    public const PURPOSE_EMAIL_CHANGE_OTP = 'email_change_otp';

    public const PURPOSE_PHONE_CHANGE_OTP = 'phone_change_otp';

    public const PURPOSE_MFA_SETUP_OTP = 'mfa_setup_otp';

    public const PURPOSE_MFA_DISABLE_OTP = 'mfa_disable_otp';

    public const PURPOSE_MFA_LOGIN_OTP = 'mfa_login_otp';

    public const ALLOWED_PROFILE_PURPOSES = [
        self::PURPOSE_PASSWORD_OTP,
        self::PURPOSE_EMAIL_CHANGE_OTP,
        self::PURPOSE_PHONE_CHANGE_OTP,
        self::PURPOSE_MFA_SETUP_OTP,
        self::PURPOSE_MFA_DISABLE_OTP,
    ];

    public const OTP_TTL_MINUTES = 10;

    public const OTP_MAX_ATTEMPTS = 5;

    public function __construct(private readonly TotpService $totp) {}

    /**
     * Terbitkan kode OTP 6 digit baru ke email akun, sekaligus membatalkan kode aktif
     * sebelumnya untuk tujuan yang sama agar hanya kode terbaru yang berlaku.
     *
     * @return array{masked_email: string, expires_in_minutes: int}
     */
    public function issueEmailOtp(User $user, string $purpose, ?string $targetValue = null): array
    {
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        $hash = $this->hashOtp($code);
        $normalTarget = $targetValue !== null && trim($targetValue) !== '' ? mb_strtolower(trim($targetValue)) : null;

        DB::transaction(function () use ($user, $purpose, $hash, $normalTarget): void {
            AccountSecurityCode::query()
                ->where('user_id', $user->id)
                ->where('purpose', $purpose)
                ->whereNull('consumed_at')
                ->update(['consumed_at' => now()]);

            AccountSecurityCode::create([
                'user_id' => $user->id,
                'purpose' => $purpose,
                'code_hash' => $hash,
                'target_value' => $normalTarget,
                'attempts' => 0,
                'expires_at' => now()->addMinutes(self::OTP_TTL_MINUTES),
                'consumed_at' => null,
                'created_at' => now(),
            ]);
        });

        $user->notify(new AccountSecurityOtpNotification($code, $purpose, self::OTP_TTL_MINUTES));

        return [
            'masked_email' => self::maskEmail($user->email),
            'expires_in_minutes' => self::OTP_TTL_MINUTES,
        ];
    }

    /**
     * Konsumsi kode OTP secara atomik menggunakan lockForUpdate() untuk menutup race condition
     * pemakaian ganda dan membatasi percobaan salah maksimal 5 kali.
     */
    public function consumeEmailOtp(User $user, string $purpose, string $rawCode, ?string $expectedTarget = null): bool
    {
        $digits = preg_replace('/\s+/', '', trim($rawCode)) ?? '';

        if (! preg_match('/^\d{6}$/', $digits)) {
            return false;
        }

        $expectedHash = $this->hashOtp($digits);
        $normalExpected = $expectedTarget !== null && trim($expectedTarget) !== '' ? mb_strtolower(trim($expectedTarget)) : null;

        return DB::transaction(function () use ($user, $purpose, $expectedHash, $normalExpected): bool {
            $record = AccountSecurityCode::query()
                ->where('user_id', $user->id)
                ->where('purpose', $purpose)
                ->whereNull('consumed_at')
                ->latest('id')
                ->lockForUpdate()
                ->first();

            if ($record === null || $record->expires_at->isPast()) {
                return false;
            }

            if ($record->attempts >= self::OTP_MAX_ATTEMPTS) {
                $record->forceFill(['consumed_at' => now()])->save();

                return false;
            }

            if ($normalExpected !== null && $record->target_value !== null && ! hash_equals($record->target_value, $normalExpected)) {
                $record->attempts++;
                if ($record->attempts >= self::OTP_MAX_ATTEMPTS) {
                    $record->consumed_at = now();
                }
                $record->save();

                return false;
            }

            if (! hash_equals($record->code_hash, $expectedHash)) {
                $record->attempts++;
                if ($record->attempts >= self::OTP_MAX_ATTEMPTS) {
                    $record->consumed_at = now();
                }
                $record->save();

                return false;
            }

            $record->forceFill(['consumed_at' => now()])->save();

            return true;
        });
    }

    /**
     * Tegakkan verifikasi bertingkat (step-up): kata sandi saat ini ATAU kode OTP email.
     *
     * @throws ValidationException
     */
    public function verifyStepUp(
        User $user,
        string $mode,
        ?string $currentPassword,
        ?string $otpCode,
        string $otpPurpose,
        ?string $expectedTarget = null,
    ): void {
        if ($mode === 'otp') {
            if (! is_string($otpCode) || ! $this->consumeEmailOtp($user, $otpPurpose, $otpCode, $expectedTarget)) {
                throw ValidationException::withMessages([
                    'otp_code' => 'Kode OTP tidak valid atau sudah kedaluwarsa. Kirim ulang kode OTP baru ke email Anda.',
                ]);
            }

            return;
        }

        if (! is_string($currentPassword) || $currentPassword === '' || ! Hash::check($currentPassword, (string) $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => 'Kata sandi saat ini salah. Jika lupa sandi lama, pilih verifikasi lewat kode OTP email.',
            ]);
        }
    }

    /**
     * Verifikasi kode MFA saat login atau menonaktifkan MFA: mendukung TOTP Authenticator,
     * Email OTP login, dan kode pemulihan 8 karakter sekali pakai (dikonsumsi secara atomik).
     */
    public function verifyMfaCode(User $user, string $rawCode): bool
    {
        $bersih = trim($rawCode);

        if ($bersih === '') {
            return false;
        }

        if ($user->mfa_method === 'totp' && is_string($user->mfa_secret) && $user->mfa_secret !== '') {
            if ($this->totp->verify($user->mfa_secret, $bersih)) {
                return true;
            }
        }

        if ($user->mfa_method === 'email') {
            if ($this->consumeEmailOtp($user, self::PURPOSE_MFA_LOGIN_OTP, $bersih)) {
                return true;
            }
        }

        return $this->consumeRecoveryCode($user, $bersih);
    }

    public function consumeRecoveryCode(User $user, string $rawCode): bool
    {
        $normal = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $rawCode) ?? '');

        if (strlen($normal) !== 8) {
            return false;
        }

        $targetHash = $this->totp->hashRecoveryCode($normal);

        return DB::transaction(function () use ($user, $targetHash): bool {
            $terkunci = User::query()->whereKey($user->id)->lockForUpdate()->first();

            if ($terkunci === null) {
                return false;
            }

            $daftar = $terkunci->mfa_recovery_codes;

            if (! is_array($daftar) || $daftar === []) {
                return false;
            }

            $sisa = [];
            $ketemu = false;

            foreach ($daftar as $tersimpan) {
                if (! $ketemu && is_string($tersimpan) && hash_equals($tersimpan, $targetHash)) {
                    $ketemu = true;

                    continue;
                }

                $sisa[] = $tersimpan;
            }

            if (! $ketemu) {
                return false;
            }

            $terkunci->forceFill(['mfa_recovery_codes' => $sisa])->save();

            return true;
        });
    }

    public function revokeOtherSessionsAndTokens(User $user, string $currentSessionId): void
    {
        if (Schema::hasTable('sessions')) {
            DB::table('sessions')
                ->where('user_id', $user->id)
                ->where('id', '!=', $currentSessionId)
                ->delete();
        }

        $user->mobileApiTokens()->active()->update(['revoked_at' => now()]);
    }

    public static function normalizePhone(string $raw): ?string
    {
        $bersih = preg_replace('/[\s\-\(\)\.]+/', '', trim($raw)) ?? '';

        if ($bersih === '') {
            return null;
        }

        if (str_starts_with($bersih, '08')) {
            $bersih = '+62'.substr($bersih, 1);
        } elseif (str_starts_with($bersih, '628')) {
            $bersih = '+'.$bersih;
        }

        if (! preg_match('/^\+[1-9][0-9]{8,14}$/', $bersih)) {
            return null;
        }

        return $bersih;
    }

    public static function maskEmail(string $email): string
    {
        [$lokal, $domain] = array_pad(explode('@', $email, 2), 2, '');

        if ($lokal === '' || $domain === '') {
            return $email;
        }

        $awalan = mb_substr($lokal, 0, min(2, mb_strlen($lokal)));

        return $awalan.'***@'.$domain;
    }

    public static function maskPhone(?string $phone): ?string
    {
        if ($phone === null || strlen($phone) < 7) {
            return null;
        }

        return substr($phone, 0, 4).'****'.substr($phone, -4);
    }

    private function hashOtp(string $digits): string
    {
        return hash_hmac('sha256', $digits, (string) config('app.key'));
    }
}

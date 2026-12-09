<?php

namespace App\Http\Controllers\Profile;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Services\Auth\AccountSecurityService;
use App\Services\Auth\TotpService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * Pengendali keamanan akun bertingkat: kirim kode OTP email 6 digit, pembaruan nomor HP
 * terverifikasi, serta aktivasi dan penonaktifan Verifikasi 2 Langkah (TOTP Authenticator
 * atau Email OTP) beserta 8 kode pemulihan sekali pakai.
 */
class AccountSecurityController extends Controller
{
    public function sendOtp(Request $request, AccountSecurityService $security): RedirectResponse
    {
        $validated = $request->validate([
            'purpose' => ['required', 'string', Rule::in(AccountSecurityService::ALLOWED_PROFILE_PURPOSES)],
            'target_value' => ['nullable', 'string', 'max:255'],
        ]);

        $user = $request->user();

        try {
            $hasil = $security->issueEmailOtp($user, $validated['purpose'], $validated['target_value'] ?? null);
        } catch (Throwable $e) {
            Log::warning('account_security.otp_mail_failed', [
                'user_id' => $user->id,
                'purpose' => $validated['purpose'],
                'error' => $e->getMessage(),
            ]);

            throw ValidationException::withMessages([
                'otp_code' => 'Layanan pengiriman email OTP sedang mengalami kendala sementara. Coba lagi beberapa saat lagi.',
            ]);
        }

        return to_route('profile')->with('kabar-keamanan', [
            'purpose' => $validated['purpose'],
            'teks' => 'Kode OTP 6 digit telah dikirim ke '.$hasil['masked_email'].' dan berlaku selama '.$hasil['expires_in_minutes'].' menit.',
        ]);
    }

    public function updatePhone(Request $request, AccountSecurityService $security): RedirectResponse
    {
        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:24'],
            'verification_mode' => ['nullable', 'string', Rule::in(['password', 'otp'])],
            'current_password' => ['nullable', 'string'],
            'otp_code' => ['nullable', 'string', 'max:12'],
        ]);

        $normal = AccountSecurityService::normalizePhone($validated['phone']);

        if ($normal === null) {
            throw ValidationException::withMessages([
                'phone' => 'Format nomor HP tidak valid. Gunakan awalan 08 atau +62 (9 sampai 15 digit).',
            ]);
        }

        $user = $request->user();
        $mode = ($validated['verification_mode'] ?? 'password') === 'otp' ? 'otp' : 'password';

        $security->verifyStepUp(
            $user,
            $mode,
            $validated['current_password'] ?? null,
            $validated['otp_code'] ?? null,
            AccountSecurityService::PURPOSE_PHONE_CHANGE_OTP,
            $normal,
        );

        $user->forceFill([
            'phone' => $normal,
            'phone_verified_at' => now(),
        ])->save();

        AuditLog::create([
            'actor_id' => $user->id,
            'action' => 'account.phone_updated',
            'entity_type' => $user->getMorphClass(),
            'entity_id' => $user->id,
            'before' => null,
            'after' => ['phone_masked' => AccountSecurityService::maskPhone($normal)],
            'ip_address' => $request->ip(),
        ]);

        return to_route('profile')->with('status', 'Nomor HP akun berhasil disimpan.');
    }

    public function beginMfaSetup(Request $request, TotpService $totp, AccountSecurityService $security): RedirectResponse
    {
        $validated = $request->validate([
            'method' => ['required', 'string', Rule::in(['totp', 'email'])],
        ]);

        $user = $request->user();

        if ($validated['method'] === 'totp') {
            $secret = $totp->generateSecret();
            $request->session()->put('mfa_setup_method', 'totp');
            $request->session()->put('mfa_setup_secret', $secret);

            return to_route('profile')->with('kabar-keamanan', [
                'purpose' => AccountSecurityService::PURPOSE_MFA_SETUP_OTP,
                'teks' => 'Kunci Authenticator dibuat. Masukkan kunci tersebut ke aplikasi Authenticator (Google Authenticator / Authy), lalu ketik kode 6 digitnya di bawah.',
            ]);
        }

        $request->session()->put('mfa_setup_method', 'email');
        $request->session()->forget('mfa_setup_secret');

        try {
            $hasil = $security->issueEmailOtp($user, AccountSecurityService::PURPOSE_MFA_SETUP_OTP);
        } catch (Throwable $e) {
            Log::warning('account_security.mfa_setup_mail_failed', [
                'user_id' => $user->id,
                'error' => $e->getMessage(),
            ]);

            throw ValidationException::withMessages([
                'mfa_code' => 'Gagal mengirim kode OTP aktivasi MFA ke email Anda. Coba lagi beberapa saat lagi.',
            ]);
        }

        return to_route('profile')->with('kabar-keamanan', [
            'purpose' => AccountSecurityService::PURPOSE_MFA_SETUP_OTP,
            'teks' => 'Kode OTP 6 digit untuk aktivasi Verifikasi 2 Langkah telah dikirim ke '.$hasil['masked_email'].'.',
        ]);
    }

    public function enableMfa(Request $request, TotpService $totp, AccountSecurityService $security): RedirectResponse
    {
        $validated = $request->validate([
            'method' => ['required', 'string', Rule::in(['totp', 'email'])],
            'mfa_code' => ['required', 'string', 'regex:/^\s*\d{6}\s*$/'],
            'verification_mode' => ['nullable', 'string', Rule::in(['password', 'otp'])],
            'current_password' => ['nullable', 'string'],
            'otp_code' => ['nullable', 'string', 'max:12'],
        ], [
            'mfa_code.required' => 'Masukkan kode verifikasi 6 digit.',
            'mfa_code.regex' => 'Kode verifikasi harus terdiri dari 6 angka.',
        ]);

        $user = $request->user();
        $method = $validated['method'];

        // Tegakkan step-up: untuk metode TOTP, wajib konfirmasi sandi saat ini atau OTP email.
        // Untuk metode Email OTP, bila pengguna punya sandi manual, wajib konfirmasi sandi saat ini;
        // bila akun Google tanpa sandi manual, kode OTP email menjadi bukti kepemilikan akun.
        $stepUpMode = ($validated['verification_mode'] ?? 'password') === 'otp' ? 'otp' : 'password';

        if ($method === 'totp') {
            $security->verifyStepUp(
                $user,
                $stepUpMode,
                $validated['current_password'] ?? null,
                $validated['otp_code'] ?? null,
                AccountSecurityService::PURPOSE_MFA_SETUP_OTP,
            );

            $secret = $request->session()->get('mfa_setup_secret');
            if (! is_string($secret) || $secret === '') {
                throw ValidationException::withMessages([
                    'mfa_code' => 'Sesi penyiapan Authenticator kedaluwarsa. Mulai ulang penyiapan Authenticator.',
                ]);
            }

            if (! $totp->verify($secret, $validated['mfa_code'])) {
                throw ValidationException::withMessages([
                    'mfa_code' => 'Kode Authenticator 6 digit tidak cocok. Pastikan jam perangkat Anda sinkron.',
                ]);
            }
        } else {
            if ($user->has_manual_password ?? true) {
                $security->verifyStepUp(
                    $user,
                    'password',
                    $validated['current_password'] ?? null,
                    null,
                    AccountSecurityService::PURPOSE_MFA_SETUP_OTP,
                );
            }

            if (! $security->consumeEmailOtp($user, AccountSecurityService::PURPOSE_MFA_SETUP_OTP, $validated['mfa_code'])) {
                throw ValidationException::withMessages([
                    'mfa_code' => 'Kode OTP aktivasi tidak cocok atau sudah kedaluwarsa.',
                ]);
            }

            $secret = null;
        }

        $plainRecovery = $totp->generateRecoveryCodes(8);
        $hashedRecovery = array_map(fn (string $code) => $totp->hashRecoveryCode($code), $plainRecovery);

        $user->forceFill([
            'mfa_enabled_at' => now(),
            'mfa_method' => $method,
            'mfa_secret' => $secret,
            'mfa_recovery_codes' => $hashedRecovery,
        ])->save();

        $request->session()->forget(['mfa_setup_method', 'mfa_setup_secret']);

        AuditLog::create([
            'actor_id' => $user->id,
            'action' => 'account.mfa_enabled',
            'entity_type' => $user->getMorphClass(),
            'entity_id' => $user->id,
            'before' => null,
            'after' => ['method' => $method],
            'ip_address' => $request->ip(),
        ]);

        return to_route('profile')
            ->with('status', 'Verifikasi 2 Langkah (MFA) aktif. Simpan 8 kode pemulihan di bawah ini di tempat terlindungi.')
            ->with('mfa_recovery_codes_once', $plainRecovery);
    }

    public function disableMfa(Request $request, AccountSecurityService $security): RedirectResponse
    {
        $validated = $request->validate([
            'verification_mode' => ['nullable', 'string', Rule::in(['password', 'otp'])],
            'current_password' => ['nullable', 'string'],
            'otp_code' => ['nullable', 'string', 'max:12'],
            'mfa_code' => ['nullable', 'string', 'max:20'],
        ]);

        $user = $request->user();

        if (! $user->hasMfaEnabled()) {
            return to_route('profile')->with('status', 'Verifikasi 2 Langkah belum aktif pada akun ini.');
        }

        $mode = ($validated['verification_mode'] ?? 'password') === 'otp' ? 'otp' : 'password';

        $security->verifyStepUp(
            $user,
            $mode,
            $validated['current_password'] ?? null,
            $validated['otp_code'] ?? null,
            AccountSecurityService::PURPOSE_MFA_DISABLE_OTP,
        );

        if ($user->mfa_method === 'totp') {
            $mfaCode = trim((string) ($validated['mfa_code'] ?? ''));

            if ($mfaCode === '' || ! $security->verifyMfaCode($user, $mfaCode)) {
                throw ValidationException::withMessages([
                    'mfa_code' => 'Masukkan kode Authenticator 6 digit atau salah satu kode pemulihan untuk menonaktifkan MFA.',
                ]);
            }
        }

        $metodeLama = $user->mfa_method;
        $user->forceFill([
            'mfa_enabled_at' => null,
            'mfa_method' => null,
            'mfa_secret' => null,
            'mfa_recovery_codes' => null,
        ])->save();

        AuditLog::create([
            'actor_id' => $user->id,
            'action' => 'account.mfa_disabled',
            'entity_type' => $user->getMorphClass(),
            'entity_id' => $user->id,
            'before' => ['method' => $metodeLama],
            'after' => null,
            'ip_address' => $request->ip(),
        ]);

        return to_route('profile')->with('status', 'Verifikasi 2 Langkah (MFA) telah dinonaktifkan.');
    }
}

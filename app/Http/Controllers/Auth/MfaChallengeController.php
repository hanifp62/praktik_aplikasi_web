<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Auth\AccountSecurityService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;
use Throwable;

/**
 * Tantangan Verifikasi 2 Langkah (MFA) sebelum sesi masuk diterbitkan.
 * Tidak pernah meloloskan pengguna tanpa validasi server-side atas TOTP, Email OTP,
 * atau kode pemulihan sekali pakai; maksimal 5 percobaan per sesi tantangan.
 */
class MfaChallengeController extends Controller
{
    public const SESSION_USER_ID = 'mfa_pending_user_id';

    public const SESSION_REMEMBER = 'mfa_pending_remember';

    public const SESSION_STARTED_AT = 'mfa_pending_at';

    public const SESSION_ATTEMPTS = 'mfa_pending_attempts';

    private const MAX_ATTEMPTS = 5;

    private const CHALLENGE_TTL_SECONDS = 600;

    public function show(Request $request): Response|RedirectResponse
    {
        $user = $this->resolvePendingUser($request);

        if ($user === null) {
            return redirect()->route('login')->with('status', 'Sesi verifikasi 2 langkah kedaluwarsa. Silakan masuk kembali.');
        }

        return Inertia::render('Auth/TwoFactorChallenge', [
            'title' => 'Verifikasi 2 Langkah',
            'metode' => $user->mfa_method ?? 'totp',
            'emailTersamar' => AccountSecurityService::maskEmail($user->email),
            'status' => $request->session()->get('status'),
        ]);
    }

    public function verify(Request $request, AccountSecurityService $security): SymfonyResponse
    {
        $user = $this->resolvePendingUser($request);

        if ($user === null) {
            return redirect()->route('login')->with('status', 'Sesi verifikasi 2 langkah kedaluwarsa. Silakan masuk kembali.');
        }

        $validated = $request->validate([
            'code' => ['required', 'string', 'max:20'],
        ], [
            'code.required' => 'Masukkan kode verifikasi 6 digit atau kode pemulihan.',
        ]);

        $attempts = (int) $request->session()->get(self::SESSION_ATTEMPTS, 0);

        if ($attempts >= self::MAX_ATTEMPTS) {
            $this->clearPending($request);

            return redirect()->route('login')->withErrors([
                'email' => 'Terlalu banyak percobaan kode verifikasi yang salah. Silakan masuk kembali.',
            ]);
        }

        if (! $security->verifyMfaCode($user, $validated['code'])) {
            $request->session()->put(self::SESSION_ATTEMPTS, $attempts + 1);

            throw ValidationException::withMessages([
                'code' => 'Kode verifikasi atau kode pemulihan tidak valid. Periksa kembali lalu coba lagi.',
            ]);
        }

        $remember = (bool) $request->session()->get(self::SESSION_REMEMBER, false);
        $this->clearPending($request);

        Auth::guard('web')->login($user, $remember);
        $request->session()->regenerate();

        return Inertia::location(redirect()->intended(route('dashboard', absolute: false)));
    }

    public function resend(Request $request, AccountSecurityService $security): RedirectResponse
    {
        $user = $this->resolvePendingUser($request);

        if ($user === null) {
            return redirect()->route('login')->with('status', 'Sesi verifikasi 2 langkah kedaluwarsa. Silakan masuk kembali.');
        }

        if ($user->mfa_method !== 'email') {
            return redirect()->route('mfa.challenge');
        }

        try {
            $hasil = $security->issueEmailOtp($user, AccountSecurityService::PURPOSE_MFA_LOGIN_OTP);
        } catch (Throwable $e) {
            Log::warning('account_security.mfa_login_mail_failed', [
                'user_id' => $user->id,
                'error' => $e->getMessage(),
            ]);

            throw ValidationException::withMessages([
                'code' => 'Gagal mengirim ulang kode OTP email. Coba lagi beberapa saat lagi.',
            ]);
        }

        return redirect()->route('mfa.challenge')->with(
            'status',
            'Kode OTP 6 digit baru telah dikirim ke '.$hasil['masked_email'].'.',
        );
    }

    private function resolvePendingUser(Request $request): ?User
    {
        $userId = $request->session()->get(self::SESSION_USER_ID);
        $startedAt = (int) $request->session()->get(self::SESSION_STARTED_AT, 0);

        if (! is_numeric($userId) || $startedAt <= 0 || (now()->timestamp - $startedAt) > self::CHALLENGE_TTL_SECONDS) {
            $this->clearPending($request);

            return null;
        }

        $user = User::query()->find((int) $userId);

        if ($user === null || ! $user->hasMfaEnabled()) {
            $this->clearPending($request);

            return null;
        }

        return $user;
    }

    private function clearPending(Request $request): void
    {
        $request->session()->forget([
            self::SESSION_USER_ID,
            self::SESSION_REMEMBER,
            self::SESSION_STARTED_AT,
            self::SESSION_ATTEMPTS,
        ]);
    }
}

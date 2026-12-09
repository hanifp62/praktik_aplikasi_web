<?php

namespace App\Http\Controllers\Auth;

use App\Actions\Logout;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use App\Services\Auth\AccountSecurityService;
use App\Services\Auth\GoogleAuthService;
use App\Support\PenyiapPratinjauDemo;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;
use Throwable;

class AuthenticatedSessionController extends Controller
{
    public function create(Request $request, GoogleAuthService $googleAuth): Response
    {
        return Inertia::render('Auth/Login', [
            'title' => 'Masuk',
            'status' => $request->session()->get('status'),
            'bolehMasukContoh' => PenyiapPratinjauDemo::bolehMasukContoh(),
            'googleAuthTersedia' => $googleAuth->isConfigured(),
        ]);
    }

    /**
     * Masuk dengan email dan kata sandi. Jika Verifikasi 2 Langkah (MFA) aktif pada akun,
     * sesi masuk ditahan di server hingga kode TOTP, Email OTP, atau kode pemulihan terverifikasi.
     */
    public function store(LoginRequest $request, AccountSecurityService $security): SymfonyResponse
    {
        $request->authenticate();

        /** @var User|null $user */
        $user = Auth::guard('web')->user();

        if ($user !== null && $user->hasMfaEnabled()) {
            $remember = $request->boolean('remember');
            $intended = $request->session()->get('url.intended');

            Auth::guard('web')->logout();
            $request->session()->regenerate();

            if (is_string($intended) && $intended !== '') {
                $request->session()->put('url.intended', $intended);
            }

            $request->session()->put(MfaChallengeController::SESSION_USER_ID, $user->id);
            $request->session()->put(MfaChallengeController::SESSION_REMEMBER, $remember);
            $request->session()->put(MfaChallengeController::SESSION_STARTED_AT, now()->timestamp);
            $request->session()->put(MfaChallengeController::SESSION_ATTEMPTS, 0);

            if ($user->mfa_method === 'email') {
                try {
                    $security->issueEmailOtp($user, AccountSecurityService::PURPOSE_MFA_LOGIN_OTP);
                } catch (Throwable $e) {
                    Log::warning('account_security.mfa_login_initial_mail_failed', [
                        'user_id' => $user->id,
                        'error' => $e->getMessage(),
                    ]);
                }
            }

            return redirect()->route('mfa.challenge');
        }

        $request->session()->regenerate();

        return Inertia::location(redirect()->intended(route('dashboard', absolute: false)));
    }

    public function destroy(Logout $logout): RedirectResponse
    {
        $logout();

        if (config('inertia.history.encrypt')) {
            Inertia::clearHistory();
        }

        return redirect('/')->header('Clear-Site-Data', '"storage"');
    }
}

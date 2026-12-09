<?php

namespace App\Http\Middleware;

use App\Models\MobileApiToken;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Autentikasi API Mobile v1 stateless via `Authorization: Bearer mm_...`.
 * Dipakai bersama oleh Aplikasi Native Expo React Native (`mobile/`) dan Aplikasi Mobile PWA (`/mobile/*`).
 * Tanpa sesi cookie sehingga bebas permukaan CSRF dan kompatibel penuh lintas platform.
 */
class AuthenticateMobileApi
{
    public function handle(Request $request, Closure $next): Response
    {
        $bearer = $request->bearerToken();

        if (! is_string($bearer) || $bearer === '') {
            return response()->json([
                'message' => 'Autentikasi Bearer token diperlukan untuk mengakses API Memount Mobile.',
            ], 401);
        }

        $token = MobileApiToken::findValid($bearer);

        if ($token === null || $token->user === null) {
            return response()->json([
                'message' => 'Token perangkat tidak valid atau sudah dicabut. Silakan masuk kembali.',
            ], 401);
        }

        $token->forceFill(['last_used_at' => now()])->saveQuietly();
        Auth::setUser($token->user);
        $request->setUserResolver(static fn () => $token->user);
        $request->attributes->set('mobile_api_token', $token);

        return $next($request);
    }
}

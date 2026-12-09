<?php

namespace App\Http\Controllers;

use App\Models\MobileApiToken;
use App\Services\Auth\GoogleAuthService;
use App\Support\PenyiapPratinjauDemo;
use App\Support\PetunjukKataSandi;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Titik masuk Aplikasi Mobile PWA terpisah (`/mobile/*`).
 *
 * Menggunakan shell mobile tersendiri tanpa bilah navigasi Web Desktop,
 * terhubung ke endpoint stateless `/api/v1/mobile/*` yang sama dengan
 * aplikasi Native Expo React Native (`mobile/`).
 */
class MobileAppController extends Controller
{
    public function show(Request $request, GoogleAuthService $googleAuth, string $tab = 'beranda', ?string $slug = null): Response
    {
        $user = $request->user();
        $bearerToken = null;

        if ($user !== null) {
            $tersimpan = $request->session()->get('mobile_pwa_bearer_token');

            if (is_string($tersimpan) && MobileApiToken::findValid($tersimpan)?->user_id === $user->id) {
                $bearerToken = $tersimpan;
            } else {
                $terbit = MobileApiToken::issueFor($user, 'Memount Mobile · PWA', 'pwa');
                $bearerToken = $terbit['plainText'];
                $request->session()->put('mobile_pwa_bearer_token', $bearerToken);
            }
        }

        return Inertia::render('Mobile/App', [
            'title' => 'Memount Mobile',
            'tabAwal' => in_array($tab, ['beranda', 'jelajah', 'mendaki', 'darurat', 'profil'], true) ? $tab : 'beranda',
            'slugAwal' => $slug,
            'tripAwal' => $request->integer('trip') ?: null,
            'mobileToken' => $bearerToken,
            'bolehMasukContoh' => PenyiapPratinjauDemo::bolehMasukContoh(),
            'googleAuthTersedia' => $googleAuth->isConfigured(),
            'petunjukSandi' => PetunjukKataSandi::teks(),
        ]);
    }
}

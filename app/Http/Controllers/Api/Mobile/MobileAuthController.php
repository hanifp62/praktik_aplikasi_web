<?php

namespace App\Http\Controllers\Api\Mobile;

use App\Enums\CompletionState;
use App\Http\Controllers\Controller;
use App\Models\HikingHistory;
use App\Models\MobileApiToken;
use App\Models\User;
use App\Support\PenyiapPratinjauDemo;
use Database\Seeders\DemoSeeder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

/**
 * Autentikasi dan sinkronisasi perangkat untuk aplikasi pendamping Mobile
 * (Mobile PWA `/mobile/*` dan aplikasi Native Expo React Native `mobile/`).
 */
class MobileAuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'device_name' => ['nullable', 'string', 'max:120'],
            'platform' => ['nullable', 'in:android,ios,pwa'],
        ]);

        $email = mb_strtolower(trim($data['email']));
        $user = User::query()->whereRaw('lower(email) = ?', [$email])->first();

        if ($user === null || ! Hash::check($data['password'], (string) $user->password)) {
            return response()->json([
                'message' => 'Email atau kata sandi tidak sesuai.',
            ], 422);
        }

        $issued = MobileApiToken::issueFor(
            $user,
            (string) ($data['device_name'] ?? 'Memount Mobile'),
            (string) ($data['platform'] ?? 'android'),
        );

        return response()->json([
            'token' => $issued['plainText'],
            'token_type' => 'Bearer',
            'device' => $this->formatDevice($issued['token']),
            'user' => $this->formatUser($user),
        ]);
    }

    public function demo(Request $request): JsonResponse
    {
        if (! PenyiapPratinjauDemo::bolehMasukContoh()) {
            return response()->json([
                'message' => 'Masuk contoh hanya tersedia pada lingkungan pratinjau/demo.',
            ], 403);
        }

        $user = User::query()->where('email', DemoSeeder::EMAIL_PENDAKI)->first();

        if ($user === null) {
            return response()->json([
                'message' => 'Akun contoh belum tersedia di basis data.',
            ], 404);
        }

        $data = $request->validate([
            'device_name' => ['nullable', 'string', 'max:120'],
            'platform' => ['nullable', 'in:android,ios,pwa'],
        ]);

        $issued = MobileApiToken::issueFor(
            $user,
            (string) ($data['device_name'] ?? 'Memount Mobile · Demo'),
            (string) ($data['platform'] ?? 'pwa'),
        );

        return response()->json([
            'token' => $issued['plainText'],
            'token_type' => 'Bearer',
            'device' => $this->formatDevice($issued['token']),
            'user' => $this->formatUser($user),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $devices = $user->mobileApiTokens()->active()->latest('last_sync_at')->get();

        return response()->json([
            'user' => $this->formatUser($user),
            'devices' => $devices->map(fn (MobileApiToken $d) => $this->formatDevice($d))->values()->all(),
        ]);
    }

    public function syncDevice(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $data = $request->validate([
            'device_name' => ['nullable', 'string', 'max:120'],
            'platform' => ['nullable', 'in:android,ios,pwa'],
            'offline_packs' => ['nullable', 'array', 'max:30'],
            'offline_packs.*' => ['string', 'max:120'],
        ]);

        /** @var MobileApiToken|null $token */
        $token = $request->attributes->get('mobile_api_token');

        if ($token === null) {
            $token = $user->mobileApiTokens()
                ->active()
                ->where('platform', $data['platform'] ?? 'pwa')
                ->latest('last_sync_at')
                ->first();

            if ($token === null) {
                $issued = MobileApiToken::issueFor(
                    $user,
                    (string) ($data['device_name'] ?? 'Memount Mobile · PWA'),
                    (string) ($data['platform'] ?? 'pwa'),
                );
                $token = $issued['token'];
            }
        }

        $token->forceFill([
            'device_name' => $data['device_name'] ?? $token->device_name,
            'offline_packs' => array_key_exists('offline_packs', $data) ? $data['offline_packs'] : $token->offline_packs,
            'last_sync_at' => now(),
            'last_used_at' => now(),
        ])->save();

        return response()->json([
            'synced_at' => $token->last_sync_at?->toIso8601String(),
            'device' => $this->formatDevice($token),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        /** @var MobileApiToken|null $token */
        $token = $request->attributes->get('mobile_api_token');
        $token?->revoke();

        return response()->json(['status' => 'logged_out']);
    }

    public function logoutAll(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $user->mobileApiTokens()->active()->update(['revoked_at' => now()]);

        return response()->json(['status' => 'all_revoked']);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatUser(User $user): array
    {
        $user->loadMissing(['profile', 'experience', 'preference']);

        $riwayat = HikingHistory::query()
            ->where('user_id', $user->id)
            ->where('completion_state', CompletionState::COMPLETED->value)
            ->with('trail:id,elevation_gain_m')
            ->get();

        $totalTanjakan = 0;
        $tertinggi = (int) ($user->experience?->highest_elevation_gain_m ?? 0);

        foreach ($riwayat as $item) {
            $naik = (int) ($item->recorded_gain_m ?? $item->trail?->elevation_gain_m ?? 0);
            $totalTanjakan += $naik;
            if ($naik > $tertinggi) {
                $tertinggi = $naik;
            }
        }

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'has_completed_profile' => $user->hasCompletedProfile(),
            'experience_level' => $user->profile?->experience_level?->label() ?? 'Pendaki',
            'region_preference' => $user->profile?->region_preference ?? 'Indonesia',
            'preferred_trip_type' => $user->preference?->preferred_trip_type?->label() ?? 'Camping',
            'stats' => [
                'completed_hikes' => $riwayat->count(),
                'total_gain_m' => $totalTanjakan,
                'highest_gain_m' => $tertinggi,
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formatDevice(MobileApiToken $token): array
    {
        return [
            'id' => $token->id,
            'device_name' => $token->device_name,
            'platform' => $token->platform,
            'offline_packs' => $token->offline_packs ?? [],
            'last_sync_at' => $token->last_sync_at?->toIso8601String(),
            'last_used_at' => $token->last_used_at?->toIso8601String(),
        ];
    }
}

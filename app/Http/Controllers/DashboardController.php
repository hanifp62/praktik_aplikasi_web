<?php

namespace App\Http\Controllers;

use App\Enums\CompletionState;
use App\Models\HikingHistory;
use App\Services\AnalyticsRecorder;
use App\Services\Dashboard\JalurUntukAnda;
use App\Services\Dashboard\KabarBeranda;
use App\Services\Dashboard\RingkasanDasbor;
use App\Services\Dashboard\TanggaTanjakan;
use App\Services\Dashboard\TenggatTrip;
use App\Support\Durasi;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Beranda berfase (spec v3 bagian 6.1, DK-45, Figma W2-01/W3-01). Isinya disusun
 * RingkasanDasbor dan kelas bagian Beranda; halaman React hanya memilih tampilan dari fasenya.
 *
 * Setiap bagian adalah prop malas (closure), jadi muat ulang parsial yang tidak memintanya,
 * misalnya lembar Pengingat yang hanya meminta daftarPengingat, tidak menghitung Beranda
 * (ruling W2-6b).
 */
class DashboardController extends Controller
{
    public function __invoke(
        Request $request,
        AnalyticsRecorder $analytics,
        RingkasanDasbor $ringkasan,
        TenggatTrip $tenggat,
        KabarBeranda $kabar,
        JalurUntukAnda $jalurLain,
        TanggaTanjakan $tangga,
    ): Response {
        $user = $request->user();

        return Inertia::render('Dashboard', [
            'title' => 'Beranda',
            'fase' => function () use ($analytics, $ringkasan, $user): array {
                $analytics->recordReturnVisitAfterTrip($user);

                return $ringkasan->props($user);
            },
            'tenggat' => fn () => $tenggat->untuk($ringkasan->konteks($user)),
            'kabar' => fn () => $kabar->untuk($ringkasan->konteks($user)),
            'jalurLain' => fn () => $jalurLain->untuk($ringkasan->konteks($user)),
            'tangga' => fn () => $tangga->untuk($ringkasan->konteks($user)),
            'profilRingkas' => function () use ($user): array {
                $user->loadMissing(['profile', 'experience', 'preference']);

                $riwayatSelesai = HikingHistory::query()
                    ->where('user_id', $user->id)
                    ->where('completion_state', CompletionState::COMPLETED->value)
                    ->with('trail:id,elevation_gain_m,distance_km')
                    ->get();

                $totalTanjakan = 0;
                $tertinggi = (int) ($user->experience?->highest_elevation_gain_m ?? 0);

                foreach ($riwayatSelesai as $item) {
                    $naik = (int) ($item->recorded_gain_m ?? $item->trail?->elevation_gain_m ?? 0);
                    $totalTanjakan += $naik;
                    if ($naik > $tertinggi) {
                        $tertinggi = $naik;
                    }
                }

                return [
                    'level' => $user->profile?->experience_level?->label(),
                    'provinsi' => $user->profile?->region_preference ?? $user->preference?->region_preference,
                    'totalPendakian' => $riwayatSelesai->count(),
                    'totalTanjakanM' => $totalTanjakan,
                    'tertinggiM' => $tertinggi,
                    'tahun' => (int) now()->year,
                ];
            },
            'aktivitasTerakhir' => function () use ($user): array {
                return HikingHistory::query()
                    ->where('user_id', $user->id)
                    ->where('completion_state', CompletionState::COMPLETED->value)
                    ->with(['trail' => fn ($q) => $q->tanpaGeometri()->with('mountain:id,name,slug,province,elevation_mdpl')])
                    ->latest('completed_at')
                    ->limit(3)
                    ->get()
                    ->map(function (HikingHistory $item): array {
                        $jarakM = $item->recorded_distance_m;
                        $jarakKm = $jarakM !== null && $jarakM > 0
                            ? number_format($jarakM / 1000, 1, ',', '.')."\u{00A0}km"
                            : ((float) ($item->trail?->distance_km ?? 0) > 0
                                ? number_format((float) $item->trail->distance_km, 1, ',', '.')."\u{00A0}km"
                                : null);

                        $naik = $item->recorded_gain_m ?? $item->trail?->elevation_gain_m;
                        $durasi = $item->recorded_moving_minutes ?? $item->trail?->estimated_duration_minutes;

                        return [
                            'id' => $item->id,
                            'slug' => $item->trail?->slug ?? '',
                            'namaJalur' => $item->namaJalur(),
                            'gunung' => $item->trail?->mountain?->name ?? 'Catatan pribadi',
                            'provinsi' => $item->trail?->mountain?->province ?? '',
                            'mdpl' => ($item->trail?->mountain?->elevation_mdpl ?? 0) > 0
                                ? number_format((int) $item->trail->mountain->elevation_mdpl, 0, ',', '.')."\u{00A0}mdpl"
                                : null,
                            'tanggal' => $item->completed_at ? $item->completed_at->copy()->timezone('Asia/Jakarta')->locale('id')->translatedFormat('j M Y') : 'Tanggal belum dicatat',
                            'jenisTrip' => $item->trip_type?->label() ?? 'Pendakian',
                            'jarakKm' => $jarakKm,
                            'tanjakanM' => $naik !== null && $naik > 0 ? number_format((int) $naik, 0, ',', '.')."\u{00A0}m" : null,
                            'durasi' => $durasi !== null && $durasi > 0 ? Durasi::panjang((int) $durasi) : null,
                            'profilElevasi' => is_array($item->trail?->elevation_profile) ? array_slice($item->trail->elevation_profile, 0, 24) : null,
                            'urlDetail' => $item->trip_plan_id !== null
                                ? route('history.summary', $item->trip_plan_id, false)
                                : route('progress', [], false),
                        ];
                    })
                    ->values()
                    ->all();
            },
        ]);
    }
}

<?php

namespace App\Http\Controllers;

use App\Enums\RouteFitLabel;
use App\Models\Trail;
use App\Services\Trails\PetaSebaranJalur;
use App\Support\Durasi;
use App\Support\MediaGunung;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

/**
 * Jelajah publik tanpa akun (Figma W1-02 dan W5).
 *
 * Hanya memuat karakteristik jalur yang berumur panjang (jarak, tanjakan, estimasi durasi,
 * gaya pendakian, jumlah pos, dan bentuk garis rute). Status resmi balai, prakiraan cuaca
 * BMKG, dan laporan komunitas yang membawa data pribadi sengaja tidak dimuat (§94, §95).
 */
class PublicExploreController extends Controller
{
    public function __invoke(Request $request, PetaSebaranJalur $peta): Response
    {
        $cari = trim((string) $request->query('q', ''));
        $gaya = strtoupper(trim((string) $request->query('gaya', '')));
        if (! in_array($gaya, ['TEKTOK', 'CAMPING'], true)) {
            $gaya = '';
        }

        $lapisan = strtolower(trim((string) $request->query('lapisan', 'satelit')));
        if (! in_array($lapisan, ['topografi', 'satelit'], true)) {
            $lapisan = 'satelit';
        }

        $kecocokanMentah = strtoupper(trim((string) $request->query('kecocokan', '')));
        $kecocokanDiminta = RouteFitLabel::tryFrom($kecocokanMentah)?->label();

        $daftar = [];
        $petaSebaran = [];

        try {
            if (Schema::hasTable('trails')) {
                $kueri = Trail::query()
                    ->published()
                    ->tanpaGeometri()
                    ->with('mountain:id,name,slug,province,elevation_mdpl')
                    ->withCount('checkpoints')
                    ->orderBy('name');

                if ($cari !== '') {
                    $pola = '%'.str_replace(['!', '%', '_'], ['!!', '!%', '!_'], mb_strtolower($cari)).'%';
                    $kueri->where(function ($q) use ($pola): void {
                        $q->whereRaw('lower('.$q->qualifyColumn('name').") like ? escape '!'", [$pola])
                            ->orWhereHas('mountain', function ($m) use ($pola): void {
                                $m->whereRaw('lower('.$m->qualifyColumn('name').") like ? escape '!'", [$pola])
                                    ->orWhereRaw('lower('.$m->qualifyColumn('province').") like ? escape '!'", [$pola]);
                            });
                    });
                }

                if ($gaya === 'CAMPING') {
                    $kueri->where('camping_available', true);
                } elseif ($gaya === 'TEKTOK') {
                    $kueri->where(function ($q): void {
                        $q->whereNull('estimated_duration_minutes')
                            ->orWhere('estimated_duration_minutes', '<=', 720);
                    });
                }

                $koleksi = $kueri->limit(60)->get();
                $petaSebaran = $peta->untuk($koleksi);

                $daftar = $koleksi->map(fn (Trail $jalur): array => [
                    'id' => $jalur->id,
                    'slug' => $jalur->slug,
                    'nama' => $jalur->name,
                    'gunung' => $jalur->mountain?->name ?? '',
                    'provinsi' => $jalur->mountain?->province ?? '',
                    'mdpl' => ($jalur->mountain?->elevation_mdpl ?? 0) > 0
                        ? number_format((int) $jalur->mountain->elevation_mdpl, 0, ',', '.')."\u{00A0}mdpl"
                        : null,
                    'jarakKm' => (float) $jalur->distance_km > 0
                        ? number_format((float) $jalur->distance_km, 1, ',', '.')."\u{00A0}km"
                        : null,
                    'tanjakanM' => $jalur->elevation_gain_m !== null && $jalur->elevation_gain_m > 0
                        ? number_format($jalur->elevation_gain_m, 0, ',', '.')."\u{00A0}m"
                        : null,
                    'durasi' => $jalur->estimated_duration_minutes !== null && $jalur->estimated_duration_minutes > 0
                        ? Durasi::panjang($jalur->estimated_duration_minutes)
                        : null,
                    'gaya' => $jalur->camping_available ? 'Camping' : 'Tektok',
                    'teknis' => $jalur->technical_demand?->label(),
                    'jumlahPos' => (int) ($jalur->checkpoints_count ?? 0),
                    'foto' => MediaGunung::fotoUntuk($jalur->slug.' '.($jalur->mountain?->slug ?? '')),
                    'profilElevasi' => is_array($jalur->elevation_profile) ? array_slice($jalur->elevation_profile, 0, 24) : null,
                    'url' => route('public.trail', $jalur, false),
                    'urlMasukDetail' => route('trails.show', $jalur, false),
                ])->values()->all();
            }
        } catch (Throwable) {
            $daftar = [];
            $petaSebaran = [];
        }

        return Inertia::render('Public/Explore', [
            'title' => 'Jelajah Jalur Indonesia',
            'description' => 'Telusuri jalur pendakian gunung Indonesia berdasarkan jarak, tanjakan, durasi, gaya pendakian, dan peta topografi maupun satelit.',
            'jalur' => $daftar,
            'petaSebaran' => $petaSebaran,
            'saringan' => [
                'q' => $cari,
                'gaya' => $gaya,
                'lapisan' => $lapisan,
                'kecocokanDiminta' => $kecocokanDiminta,
            ],
        ]);
    }
}

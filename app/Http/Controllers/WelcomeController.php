<?php

namespace App\Http\Controllers;

use App\Models\Trail;
use App\Support\Durasi;
use App\Support\GayaPendakianJalur;
use App\Support\MediaGunung;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

/**
 * Halaman depan publik: menjelaskan tujuan aplikasi, menyediakan bilah pencarian jalur,
 * sumber data, dan menyajikan contoh jalur terbit (R-022) tanpa status resmi atau cuaca
 * yang cepat basi (§94, §95).
 */
class WelcomeController extends Controller
{
    /** Urutan prioritas gunung unggulan sesuai prototipe Figma (W1-01). */
    private const URUTAN_PILIHAN = ['andong', 'prau', 'papandayan', 'gede'];

    public function __invoke(): Response
    {
        $contohJalur = [];
        $jalurPilihan = [];
        $totalJalur = 0;

        try {
            if (Schema::hasTable('trails')) {
                $totalJalur = Trail::query()->published()->count();

                $semua = Trail::query()
                    ->published()
                    ->tanpaGeometri()
                    ->with('mountain:id,name,slug,province,elevation_mdpl')
                    ->withCount('checkpoints')
                    ->orderBy('id')
                    ->limit(12)
                    ->get();

                $format = static fn (Trail $jalur): array => [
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
                    'gaya' => GayaPendakianJalur::labelUtama($jalur),
                    'teknis' => $jalur->technical_demand?->label(),
                    'jumlahPos' => (int) ($jalur->checkpoints_count ?? 0),
                    'foto' => MediaGunung::fotoUntuk($jalur->slug.' '.($jalur->mountain?->slug ?? '')),
                    'profilElevasi' => is_array($jalur->elevation_profile) ? array_slice($jalur->elevation_profile, 0, 24) : null,
                    'url' => route('public.trail', $jalur, false),
                ];

                $contohJalur = $semua->take(3)->map($format)->values()->all();

                $terpilih = collect();
                $gunungDipakai = [];

                foreach (self::URUTAN_PILIHAN as $kunci) {
                    $cocok = $semua->first(function (Trail $j) use ($kunci, $gunungDipakai): bool {
                        if (in_array($j->mountain_id, $gunungDipakai, true)) {
                            return false;
                        }
                        $teks = strtolower($j->slug.' '.($j->mountain?->slug ?? ''));

                        return str_contains($teks, $kunci);
                    });
                    if ($cocok !== null) {
                        $terpilih->push($cocok);
                        $gunungDipakai[] = $cocok->mountain_id;
                    }
                }

                foreach ($semua as $j) {
                    if ($terpilih->count() >= 4) {
                        break;
                    }
                    if (! $terpilih->contains('id', $j->id)) {
                        $terpilih->push($j);
                    }
                }

                $jalurPilihan = $terpilih->take(4)->map($format)->values()->all();
            }
        } catch (Throwable) {
            $contohJalur = [];
            $jalurPilihan = [];
            $totalJalur = 0;
        }

        return Inertia::render('Welcome', [
            'title' => config('app.name').': '.config('brand.tagline'),
            'description' => config('brand.description'),
            'contohJalur' => $contohJalur,
            'jalurPilihan' => $jalurPilihan,
            'totalJalur' => $totalJalur,
        ]);
    }
}

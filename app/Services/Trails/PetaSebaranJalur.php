<?php

namespace App\Services\Trails;

use App\Models\Trail;
use App\Support\KatalogGeometriJalur;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Bentuk jalur untuk peta sebaran Jelajah, satu query untuk satu halaman hasil.
 *
 * Pada PostgreSQL/PostGIS geometri dibaca langsung dari kolom `geometry` (disederhanakan
 * ~11 m). Pada lingkungan SQLite pratinjau/demo tanpa PostGIS, hanya slug jalur katalog
 * Indonesia terverifikasi di KatalogGeometriJalur yang menyediakan garis rute GeoJSON;
 * jalur uji acak tanpa geometri tetap kosong.
 */
final class PetaSebaranJalur
{
    /** Toleransi penyederhanaan dalam derajat, sekitar 11 m di khatulistiwa. */
    private const TOLERANSI = 0.0001;

    /**
     * @param  Collection<int, Trail>  $trails
     * @return array<int, array{id: int, geometri: array<string, mixed>, awal: array{0: float, 1: float}}>
     */
    public function untuk(Collection $trails): array
    {
        if ($trails->isEmpty()) {
            return [];
        }

        if (! Trail::spatialSupported()) {
            return $trails
                ->map(function (Trail $trail): ?array {
                    $geo = KatalogGeometriJalur::geoJsonUntukSlug($trail->slug);
                    $awal = KatalogGeometriJalur::titikAwalUntukSlug($trail->slug);

                    if ($geo === null || $awal === null) {
                        return null;
                    }

                    return [
                        'id' => (int) $trail->id,
                        'geometri' => $geo,
                        'awal' => $awal,
                    ];
                })
                ->filter()
                ->values()
                ->all();
        }

        $ids = $trails->pluck('id')->map(fn ($id) => (int) $id)->all();
        $tanda = implode(',', array_fill(0, count($ids), '?'));

        $baris = collect(DB::select(
            "SELECT id,
                    ST_AsGeoJSON(ST_Simplify(geometry::geometry, ?), 6) AS geojson,
                    ST_X(ST_StartPoint(geometry::geometry)) AS lng,
                    ST_Y(ST_StartPoint(geometry::geometry)) AS lat
             FROM trails
             WHERE id IN ({$tanda}) AND geometry IS NOT NULL",
            [self::TOLERANSI, ...$ids]
        ))->keyBy('id');

        // Urutan mengikuti daftar, supaya peta dan daftar menyebut jalur yang sama
        // dalam urutan yang sama.
        return collect($ids)
            ->map(fn (int $id) => $baris->get($id))
            ->filter(fn ($b) => $b !== null && $b->geojson !== null && $b->lng !== null && $b->lat !== null)
            ->map(fn ($b) => [
                'id' => (int) $b->id,
                'geometri' => json_decode($b->geojson, true),
                'awal' => [(float) $b->lng, (float) $b->lat],
            ])
            ->values()
            ->all();
    }
}

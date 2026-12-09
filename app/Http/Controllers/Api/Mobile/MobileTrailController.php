<?php

namespace App\Http\Controllers\Api\Mobile;

use App\Enums\OfficialStatusValue;
use App\Enums\RouteFitLabel;
use App\Http\Controllers\Controller;
use App\Models\Trail;
use App\Models\User;
use App\Services\ConditionAggregatorService;
use App\Services\TrailFitService;
use App\Services\Trails\PetaSebaranJalur;
use App\Services\Trails\StatusJalurRingkas;
use App\Services\Trails\TrailDetailPage;
use App\Services\WeatherService;
use App\Support\Durasi;
use App\Support\GayaPendakianJalur;
use App\Support\MediaGunung;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Endpoint katalog jalur, peta GeoJSON, Route Fit, dan prakiraan cuaca BMKG live
 * untuk aplikasi pendamping Mobile (PWA & Expo React Native).
 */
class MobileTrailController extends Controller
{
    public function index(
        Request $request,
        TrailFitService $fitService,
        StatusJalurRingkas $statusService,
        PetaSebaranJalur $petaService,
    ): JsonResponse {
        /** @var User $user */
        $user = $request->user();
        $q = trim((string) $request->query('q', ''));
        $region = trim((string) $request->query('region', ''));
        $gaya = strtoupper(trim((string) $request->query('gaya', '')));
        $kecocokan = strtoupper(trim((string) $request->query('kecocokan', '')));

        $query = Trail::query()
            ->published()
            ->tanpaGeometri()
            ->with('mountain:id,name,slug,province,region,elevation_mdpl,latitude,longitude')
            ->withCount('checkpoints')
            ->orderBy('name');

        if ($q !== '') {
            $pola = '%'.str_replace(['!', '%', '_'], ['!!', '!%', '!_'], mb_strtolower($q)).'%';
            $query->where(function ($sub) use ($pola): void {
                $sub->whereRaw('lower('.$sub->qualifyColumn('name').") like ? escape '!'", [$pola])
                    ->orWhereHas('mountain', function ($m) use ($pola): void {
                        $m->whereRaw('lower('.$m->qualifyColumn('name').") like ? escape '!'", [$pola])
                            ->orWhereRaw('lower('.$m->qualifyColumn('province').") like ? escape '!'", [$pola]);
                    });
            });
        }

        if ($region !== '') {
            $query->whereHas('mountain', function ($m) use ($region): void {
                $m->where('province', $region)->orWhere('region', $region);
            });
        }

        if ($gaya !== '') {
            GayaPendakianJalur::terapkanPadaKueri($query, $gaya);
        }

        $trails = $query->limit(50)->get();
        $dinilai = $user->hasCompletedProfile();
        $fits = $dinilai ? $fitService->forTrails($user, $trails) : [];
        $statuses = $statusService->untuk($trails);
        $petaMap = collect($petaService->untuk($trails))->keyBy('id');

        $items = $trails
            ->map(function (Trail $trail) use ($fits, $statuses, $petaMap): array {
                $fit = $fits[$trail->id] ?? null;
                $status = $statuses[$trail->id] ?? null;
                $geo = $petaMap->get($trail->id);

                return [
                    'id' => $trail->id,
                    'slug' => $trail->slug,
                    'name' => $trail->name,
                    'mountain' => $trail->mountain?->name ?? '',
                    'province' => $trail->mountain?->province ?? '',
                    'elevation_mdpl' => (int) ($trail->mountain?->elevation_mdpl ?? 0),
                    'distance_km' => $trail->distance_km !== null ? (float) $trail->distance_km : null,
                    'elevation_gain_m' => $trail->elevation_gain_m !== null ? (int) $trail->elevation_gain_m : null,
                    'duration_minutes' => $trail->estimated_duration_minutes,
                    'duration_label' => Durasi::pendek($trail->estimated_duration_minutes),
                    'trip_style' => GayaPendakianJalur::labelUtama($trail),
                    'technical_demand' => $trail->technical_demand?->label(),
                    'beginner_guide' => GayaPendakianJalur::panduanPemula($trail),
                    'checkpoints_count' => (int) ($trail->checkpoints_count ?? 0),
                    'photo_url' => MediaGunung::fotoUntuk($trail->slug.' '.($trail->mountain?->slug ?? '')),
                    'route_fit' => $fit === null ? null : [
                        'label' => $fit->label?->value,
                        'text' => RouteFitLabel::textFor($fit->label),
                        'reason' => $fit->alasan,
                    ],
                    'official_status' => [
                        'value' => $status['status'] ?? OfficialStatusValue::UNKNOWN->value,
                        'label' => $status['label'] ?? 'Belum diketahui',
                    ],
                    'weather_adm4_code' => $trail->weather_adm4_code,
                    'weather_reference_area' => $trail->weather_reference_area,
                    'geometry' => $geo['geometri'] ?? null,
                    'start_point' => $geo['awal'] ?? null,
                ];
            })
            ->when($kecocokan !== '', fn ($col) => $col->filter(fn (array $item) => ($item['route_fit']['label'] ?? null) === $kecocokan))
            ->values()
            ->all();

        return response()->json([
            'data' => $items,
            'map_tiles' => [
                'satellite' => array_values(array_filter((array) config('hiking.map.satellite_tiles'))),
                'topography' => array_values(array_filter((array) config('hiking.map.raster_tiles'))),
                'satellite_attribution' => config('hiking.map.satellite_attribution'),
                'topography_attribution' => config('hiking.map.attribution'),
            ],
        ]);
    }

    public function show(Request $request, Trail $trail, TrailDetailPage $detailPage): JsonResponse
    {
        abort_unless($trail->terbit(), 404);

        $trail->loadMissing(['mountain', 'checkpoints', 'segments', 'dataSource']);
        $props = $detailPage->props($trail, $request->user());

        return response()->json([
            'trail' => [
                'id' => $trail->id,
                'slug' => $trail->slug,
                'name' => $trail->name,
                'description' => $trail->description,
                'mountain' => $trail->mountain?->name,
                'province' => $trail->mountain?->province,
                'elevation_mdpl' => (int) ($trail->mountain?->elevation_mdpl ?? 0),
                'distance_km' => $trail->distance_km !== null ? (float) $trail->distance_km : null,
                'elevation_gain_m' => $trail->elevation_gain_m,
                'duration_minutes' => $trail->estimated_duration_minutes,
                'camping_available' => (bool) $trail->camping_available,
                'photo_url' => MediaGunung::fotoUntuk($trail->slug.' '.($trail->mountain?->slug ?? '')),
            ],
            'route_fit' => $props['kecocokan'],
            'official_status' => $props['statusResmi'],
            'volcano_status' => $props['gunungApi'],
            'weather' => $props['cuaca'],
            'checkpoints' => $props['pos'],
            'elevation_profile' => $props['profilElevasi'],
            'map' => $props['petaJalur'],
            'community_reports' => $props['komunitas'],
            'preparation' => $props['persiapan'],
            'sources' => $props['sumber'],
        ]);
    }

    public function weather(Trail $trail, WeatherService $weather, ConditionAggregatorService $conditions): JsonResponse
    {
        abort_unless($trail->terbit(), 404);

        $weather->pastikanSegar($trail);
        $kondisi = $conditions->forTrail($trail);
        $cuaca = $kondisi['weather_context'];

        return response()->json([
            'trail_slug' => $trail->slug,
            'adm4_code' => $trail->weather_adm4_code,
            'reference_area' => $cuaca['reference_area'] ?? $trail->weather_reference_area,
            'source' => $cuaca['source'],
            'available' => (bool) $cuaca['available'],
            'freshness' => $cuaca['freshness'],
            'fetched_at' => $cuaca['fetched_at'] ?? null,
            'fetched_at_display' => $cuaca['fetched_at_display'] ?? null,
            'timezone_label' => $cuaca['timezone_label'] ?? 'WIB',
            'message' => $cuaca['message'] ?? null,
            'forecast' => collect($cuaca['forecast'] ?? [])->take(8)->map(fn ($s) => [
                'forecast_at' => $s->forecast_at?->toIso8601String(),
                'local_datetime' => $s->local_datetime,
                'description' => $s->weather_description,
                'temperature_c' => $s->temperature_c !== null ? (float) $s->temperature_c : null,
                'humidity_percent' => $s->humidity_percent !== null ? (int) $s->humidity_percent : null,
                'wind_speed_kmh' => $s->wind_speed_kmh !== null ? (float) $s->wind_speed_kmh : null,
                'wind_direction' => $s->wind_direction,
            ])->values()->all(),
        ]);
    }
}

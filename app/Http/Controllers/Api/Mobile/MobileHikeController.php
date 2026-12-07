<?php

namespace App\Http\Controllers\Api\Mobile;

use App\Enums\CompletionState;
use App\Enums\PreparationStatus;
use App\Enums\TripStatus;
use App\Enums\TripType;
use App\Http\Controllers\Controller;
use App\Models\HikeTrackPoint;
use App\Models\HikingHistory;
use App\Models\MobileApiToken;
use App\Models\Trail;
use App\Models\TripPlan;
use App\Models\TripPreparationItem;
use App\Models\User;
use App\Services\ConditionAggregatorService;
use App\Services\PreparationService;
use App\Services\Trips\PendakianAktif;
use App\Services\Trips\TripLifecycle;
use App\Services\WeatherService;
use App\Support\Durasi;
use App\Support\GpxTrack;
use App\Support\KatalogGeometriJalur;
use App\Support\MediaGunung;
use App\Support\Timezone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

/**
 * Siklus hidup pendakian, pelacakan GPS langsung, penandaan pos, paket luring, dan
 * sinkronisasi riwayat untuk aplikasi Mobile (PWA & Expo Native).
 *
 * Setiap pendakian yang diselesaikan di sini langsung menulis ke HikingHistory +
 * HikingSession + HikeTrackPoint sehingga Web Desktop langsung memperbarui Beranda
 * dan Riwayat & progres secara real-time.
 */
class MobileHikeController extends Controller
{
    public function dashboard(Request $request, PendakianAktif $pendakianAktif): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $aktif = $pendakianAktif->untuk($user);

        $rencana = TripPlan::query()
            ->whereBelongsTo($user)
            ->whereIn('status', [TripStatus::PLANNED->value, TripStatus::READY_FOR_DEPARTURE->value, TripStatus::IN_PROGRESS->value])
            ->with(['trail.mountain', 'trail.checkpoints', 'preparationItems', 'hikingSession'])
            ->orderBy('planned_date')
            ->limit(5)
            ->get()
            ->map(fn (TripPlan $trip) => $this->formatTrip($trip))
            ->values()
            ->all();

        $riwayat = HikingHistory::query()
            ->where('user_id', $user->id)
            ->where('completion_state', CompletionState::COMPLETED->value)
            ->with(['trail.mountain'])
            ->latest('completed_at')
            ->limit(5)
            ->get()
            ->map(function (HikingHistory $h): array {
                $jarakKm = $h->recorded_distance_m !== null
                    ? round($h->recorded_distance_m / 1000, 1)
                    : ($h->trail?->distance_km !== null ? (float) $h->trail->distance_km : null);

                return [
                    'id' => $h->id,
                    'trip_plan_id' => $h->trip_plan_id,
                    'trail_slug' => $h->trail?->slug,
                    'trail_name' => $h->namaJalur(),
                    'mountain' => $h->trail?->mountain?->name ?? 'Catatan pribadi',
                    'trip_type' => $h->trip_type?->label() ?? 'Pendakian',
                    'completed_at' => $h->completed_at?->toIso8601String(),
                    'distance_km' => $jarakKm,
                    'elevation_gain_m' => $h->recorded_gain_m ?? $h->trail?->elevation_gain_m,
                    'moving_minutes' => $h->recorded_moving_minutes ?? $h->trail?->estimated_duration_minutes,
                    'photo_url' => MediaGunung::fotoUntuk(($h->trail?->slug ?? '').' '.($h->trail?->mountain?->slug ?? '')),
                ];
            })
            ->values()
            ->all();

        return response()->json([
            'active_hike' => $aktif,
            'upcoming_trips' => $rencana,
            'recent_hikes' => $riwayat,
            'emergency' => [
                'national_emergency' => '112',
                'basarnas' => '115',
                'note' => 'Hubungi 112 (Darurat Nasional) atau 115 (BASARNAS) bila terjadi kecelakaan atau tersesat di jalur.',
            ],
        ]);
    }

    public function trips(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $trips = TripPlan::query()
            ->whereBelongsTo($user)
            ->with(['trail.mountain', 'trail.checkpoints', 'preparationItems', 'hikingSession'])
            ->orderByDesc('planned_date')
            ->limit(20)
            ->get()
            ->map(fn (TripPlan $trip) => $this->formatTrip($trip))
            ->values()
            ->all();

        return response()->json(['data' => $trips]);
    }

    public function storeTrip(Request $request, PreparationService $preparation): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $data = $request->validate([
            'trail_slug' => ['required', 'string', 'exists:trails,slug'],
            'planned_date' => ['nullable', 'date'],
            'trip_type' => ['nullable', 'in:TEKTOK,CAMPING,MULTI_DAY'],
            'participants_count' => ['nullable', 'integer', 'min:1', 'max:25'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $trail = Trail::query()->published()->where('slug', $data['trail_slug'])->firstOrFail();
        $tanggal = $data['planned_date'] ?? Timezone::earliestDateInIndonesia();
        $jenis = TripType::tryFrom((string) ($data['trip_type'] ?? ($trail->camping_available ? 'CAMPING' : 'TEKTOK'))) ?? TripType::TEKTOK;

        $trip = TripPlan::create([
            'user_id' => $user->id,
            'trail_id' => $trail->id,
            'name' => $trail->name,
            'planned_date' => $tanggal,
            'end_date' => $jenis === TripType::TEKTOK ? $tanggal : Carbon::parse($tanggal)->addDay()->toDateString(),
            'start_time' => '06:00',
            'participants_count' => (int) ($data['participants_count'] ?? 1),
            'trip_type' => $jenis->value,
            'notes' => $data['notes'] ?? null,
            'status' => TripStatus::PLANNED->value,
        ]);

        $preparation->generateFor($trip);
        $trip->load(['trail.mountain', 'trail.checkpoints', 'preparationItems', 'hikingSession']);

        return response()->json([
            'trip' => $this->formatTrip($trip),
        ], 201);
    }

    public function togglePreparationItem(Request $request, TripPlan $trip, TripPreparationItem $item): JsonResponse
    {
        $this->authorize('update', $trip);
        abort_unless($item->trip_plan_id === $trip->id, 404);

        $baru = $item->status === PreparationStatus::CONFIRMED
            ? PreparationStatus::NOT_CONFIRMED
            : PreparationStatus::CONFIRMED;

        $item->update([
            'status' => $baru->value,
        ]);

        return response()->json([
            'item' => [
                'id' => $item->id,
                'label' => $item->label,
                'is_critical' => (bool) $item->is_critical,
                'status' => $item->status->value,
            ],
        ]);
    }

    public function start(Request $request, TripPlan $trip, TripLifecycle $lifecycle): JsonResponse
    {
        $this->authorize('update', $trip);

        if ($trip->status !== TripStatus::IN_PROGRESS) {
            if ($penolakan = $lifecycle->refusal($trip, TripStatus::IN_PROGRESS) ?? $lifecycle->start($trip)) {
                return response()->json(['message' => $penolakan], 422);
            }
        }

        $trip->refresh()->load(['trail.mountain', 'trail.checkpoints', 'preparationItems', 'hikingSession']);
        $this->sentuhSinkronPerangkat($request);

        return response()->json([
            'status' => 'started',
            'trip' => $this->formatTrip($trip),
        ]);
    }

    public function arriveCheckpoint(Request $request, TripPlan $trip): JsonResponse
    {
        $this->authorize('update', $trip);

        $data = $request->validate([
            'sequence' => ['required', 'integer', 'min:1'],
        ]);

        $sesi = $trip->hikingSession;

        if ($sesi === null || $sesi->ended_at !== null) {
            return response()->json(['message' => 'Belum ada sesi pendakian aktif untuk trip ini.'], 409);
        }

        $checkpoint = $trip->trail->checkpoints()->where('sequence', $data['sequence'])->first();

        if ($checkpoint === null) {
            return response()->json(['message' => 'Pos tidak ditemukan pada jalur ini.'], 404);
        }

        $sesi->forceFill([
            'current_checkpoint_id' => $checkpoint->id,
            'reached_checkpoint_sequence' => max((int) ($sesi->reached_checkpoint_sequence ?? 0), $checkpoint->sequence),
            'location_updated_at' => now(),
        ])->save();

        $this->sentuhSinkronPerangkat($request);

        return response()->json([
            'status' => 'arrived',
            'reached_checkpoint_sequence' => $sesi->reached_checkpoint_sequence,
            'checkpoint' => [
                'id' => $checkpoint->id,
                'sequence' => $checkpoint->sequence,
                'name' => $checkpoint->name,
                'elevation_m' => $checkpoint->elevation_m,
            ],
        ]);
    }

    public function pause(Request $request, TripPlan $trip): JsonResponse
    {
        $this->authorize('update', $trip);

        $sesi = $trip->hikingSession;

        if ($sesi === null || $sesi->ended_at !== null) {
            return response()->json(['message' => 'Belum ada sesi pendakian aktif.'], 409);
        }

        $sesi->mulaiJeda(now());
        $sesi->refresh();

        return response()->json([
            'status' => $sesi->status->value,
            'paused_at' => $sesi->paused_at?->toIso8601String(),
            'paused_seconds' => (int) $sesi->paused_seconds,
        ]);
    }

    public function resume(Request $request, TripPlan $trip): JsonResponse
    {
        $this->authorize('update', $trip);

        $sesi = $trip->hikingSession;

        if ($sesi === null || $sesi->ended_at !== null) {
            return response()->json(['message' => 'Belum ada sesi pendakian aktif.'], 409);
        }

        $sesi->lanjutkanJeda(now());
        $sesi->refresh();

        return response()->json([
            'status' => $sesi->status->value,
            'paused_at' => $sesi->paused_at?->toIso8601String(),
            'paused_seconds' => (int) $sesi->paused_seconds,
        ]);
    }

    public function storeTrack(Request $request, TripPlan $trip): JsonResponse
    {
        $this->authorize('update', $trip);

        $sesi = $trip->hikingSession;

        if ($sesi === null) {
            return response()->json(['message' => 'Sesi pendakian belum dimulai.'], 409);
        }

        $data = $request->validate([
            'points' => ['required', 'array', 'min:1', 'max:500'],
            'points.*.latitude' => ['required', 'numeric', 'between:-90,90'],
            'points.*.longitude' => ['required', 'numeric', 'between:-180,180'],
            'points.*.elevation_m' => ['nullable', 'numeric', 'between:-50,5500'],
            'points.*.accuracy_m' => ['nullable', 'numeric', 'min:0', 'max:5000'],
            'points.*.recorded_at' => ['nullable', 'date'],
        ]);

        $tersimpan = 0;
        $dasarWaktu = now();

        foreach ($data['points'] as $idx => $p) {
            $waktuRekam = isset($p['recorded_at'])
                ? Carbon::parse($p['recorded_at'])
                : $dasarWaktu->copy()->addSeconds($idx);

            HikeTrackPoint::updateOrCreate(
                [
                    'hiking_session_id' => $sesi->id,
                    'recorded_at' => $waktuRekam,
                ],
                [
                    'latitude' => (float) $p['latitude'],
                    'longitude' => (float) $p['longitude'],
                    'elevation_m' => isset($p['elevation_m']) ? (float) $p['elevation_m'] : null,
                    'accuracy_m' => isset($p['accuracy_m']) ? (float) $p['accuracy_m'] : null,
                ],
            );
            $tersimpan++;
        }

        $this->sentuhSinkronPerangkat($request);

        return response()->json([
            'stored_points' => $tersimpan,
            'total_points' => HikeTrackPoint::query()->where('hiking_session_id', $sesi->id)->count(),
        ]);
    }

    public function finish(Request $request, TripPlan $trip, TripLifecycle $lifecycle): JsonResponse
    {
        $this->authorize('update', $trip);

        $data = $request->validate([
            'completion_state' => ['nullable', 'in:COMPLETED,PARTIAL,ABANDONED'],
            'personal_notes' => ['nullable', 'string', 'max:1000'],
            'distance_m' => ['nullable', 'integer', 'min:0', 'max:300000'],
            'gain_m' => ['nullable', 'integer', 'min:0', 'max:15000'],
            'moving_minutes' => ['nullable', 'integer', 'min:0', 'max:14400'],
        ]);

        $state = CompletionState::tryFrom((string) ($data['completion_state'] ?? 'COMPLETED')) ?? CompletionState::COMPLETED;

        if ($penolakan = $lifecycle->refusal($trip, TripStatus::COMPLETED) ?? $lifecycle->complete(
            $trip,
            $state,
            $data['personal_notes'] ?? null,
            $request->user(),
        )) {
            return response()->json(['message' => $penolakan], 422);
        }

        $trip->refresh()->load(['history', 'hikingSession', 'trail']);
        $riwayat = $trip->history;

        if ($riwayat !== null) {
            $titik = $trip->hikingSession === null
                ? collect()
                : HikeTrackPoint::query()->where('hiking_session_id', $trip->hikingSession->id)->orderBy('recorded_at')->get();

            $jarakM = $data['distance_m'] ?? null;
            $naikM = $data['gain_m'] ?? null;

            if ($jarakM === null && $titik->count() >= 2) {
                $coords = $titik->map(fn (HikeTrackPoint $t) => [(float) $t->longitude, (float) $t->latitude])->all();
                $jarakM = (int) round(GpxTrack::lengthKm($coords) * 1000);
            }

            if ($naikM === null && $titik->count() >= 2) {
                $elevs = $titik->pluck('elevation_m')->map(fn ($m) => $m === null ? null : (float) $m)->all();
                $naikM = GpxTrack::gainLoss($elevs)['gain'] ?? null;
            }

            $menit = $data['moving_minutes'] ?? ($trip->hikingSession?->detikBergerak() !== null
                ? max(1, intdiv((int) $trip->hikingSession->detikBergerak(), 60))
                : null);

            if ($jarakM !== null || $naikM !== null || $menit !== null) {
                $riwayat->forceFill([
                    'recorded_distance_m' => $jarakM ?? ($trip->trail->distance_km !== null ? (int) round((float) $trip->trail->distance_km * 1000) : null),
                    'recorded_gain_m' => $naikM ?? $trip->trail->elevation_gain_m,
                    'recorded_moving_minutes' => $menit ?? $trip->trail->estimated_duration_minutes,
                    'numbers_edited_at' => now(),
                ])->save();
            }
        }

        $this->sentuhSinkronPerangkat($request);

        return response()->json([
            'status' => 'completed',
            'history_id' => $riwayat?->id,
            'summary_url' => route('history.summary', $trip, false),
            'synced_to_web' => true,
        ]);
    }

    public function offlinePack(
        Request $request,
        TripPlan $trip,
        WeatherService $weather,
        ConditionAggregatorService $conditions,
    ): JsonResponse {
        $this->authorize('view', $trip);

        $trip->loadMissing(['trail.mountain', 'trail.checkpoints', 'preparationItems']);
        $trail = $trip->trail;

        $weather->pastikanSegar($trail);
        $kondisi = $conditions->forTrail($trail);
        $geo = $trail->readGeoJson('geometry') ?? KatalogGeometriJalur::geoJsonUntukSlug($trail->slug);

        $this->sentuhSinkronPerangkat($request, $trail->slug);

        return response()->json([
            'pack_version' => now()->format('YmdHis'),
            'generated_at' => now()->toIso8601String(),
            'trip' => $this->formatTrip($trip),
            'trail' => [
                'id' => $trail->id,
                'slug' => $trail->slug,
                'name' => $trail->name,
                'mountain' => $trail->mountain?->name,
                'province' => $trail->mountain?->province,
                'distance_km' => $trail->distance_km !== null ? (float) $trail->distance_km : null,
                'elevation_gain_m' => $trail->elevation_gain_m,
                'geometry' => $geo,
                'elevation_profile' => $trail->elevation_profile ?? [],
                'checkpoints' => $trail->checkpoints->sortBy('sequence')->map(fn ($cp, int $idx) => [
                    'id' => $cp->id,
                    'sequence' => $cp->sequence,
                    'name' => $cp->name,
                    'elevation_m' => $cp->elevation_m,
                    'coordinates' => ($cp->longitude !== null && $cp->latitude !== null)
                        ? [(float) $cp->longitude, (float) $cp->latitude]
                        : KatalogGeometriJalur::koordinatPos($trail->slug, $idx, $trail->checkpoints->count()),
                ])->values()->all(),
            ],
            'official_status' => $kondisi['official_status'],
            'weather' => [
                'available' => (bool) $kondisi['weather_context']['available'],
                'source' => $kondisi['weather_context']['source'],
                'reference_area' => $kondisi['weather_context']['reference_area'] ?? $trail->weather_reference_area,
                'fetched_at' => $kondisi['weather_context']['fetched_at'] ?? null,
                'forecast' => collect($kondisi['weather_context']['forecast'] ?? [])->take(6)->map(fn ($s) => [
                    'local_datetime' => $s->local_datetime,
                    'description' => $s->weather_description,
                    'temperature_c' => $s->temperature_c !== null ? (float) $s->temperature_c : null,
                    'humidity_percent' => $s->humidity_percent !== null ? (int) $s->humidity_percent : null,
                ])->values()->all(),
            ],
            'emergency' => [
                'national_emergency' => '112',
                'basarnas' => '115',
                'basecamp' => $trail->starting_point ?? 'Basecamp jalur resmi',
            ],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatTrip(TripPlan $trip): array
    {
        $trail = $trip->trail;
        $kritis = $trip->preparationItems->where('is_critical', true);
        $dikonfirmasi = $kritis->where('status', PreparationStatus::CONFIRMED)->count();
        $sesi = $trip->hikingSession;

        return [
            'id' => $trip->id,
            'name' => $trip->name,
            'status' => $trip->status->value,
            'trip_type' => $trip->trip_type?->label() ?? 'Pendakian',
            'planned_date' => $trip->planned_date?->toDateString(),
            'end_date' => $trip->end_date?->toDateString(),
            'participants_count' => (int) ($trip->participants_count ?? 1),
            'trail' => [
                'id' => $trail->id,
                'slug' => $trail->slug,
                'name' => $trail->name,
                'mountain' => $trail->mountain?->name ?? '',
                'province' => $trail->mountain?->province ?? '',
                'distance_km' => $trail->distance_km !== null ? (float) $trail->distance_km : null,
                'elevation_gain_m' => $trail->elevation_gain_m,
                'duration_label' => Durasi::pendek($trail->estimated_duration_minutes),
                'photo_url' => MediaGunung::fotoUntuk($trail->slug.' '.($trail->mountain?->slug ?? '')),
                'checkpoints' => $trail->checkpoints->sortBy('sequence')->map(fn ($cp) => [
                    'id' => $cp->id,
                    'sequence' => $cp->sequence,
                    'name' => $cp->name,
                    'elevation_m' => $cp->elevation_m,
                ])->values()->all(),
            ],
            'preparation' => [
                'critical_total' => $kritis->count(),
                'critical_confirmed' => $dikonfirmasi,
                'items' => $trip->preparationItems->map(fn ($item) => [
                    'id' => $item->id,
                    'label' => $item->label,
                    'category' => $item->category,
                    'is_critical' => (bool) $item->is_critical,
                    'status' => $item->status->value,
                ])->values()->all(),
            ],
            'session' => $sesi === null ? null : [
                'id' => $sesi->id,
                'status' => $sesi->status->value,
                'started_at' => $sesi->started_at?->toIso8601String(),
                'ended_at' => $sesi->ended_at?->toIso8601String(),
                'paused_at' => $sesi->paused_at?->toIso8601String(),
                'paused_seconds' => (int) $sesi->paused_seconds,
                'reached_checkpoint_sequence' => (int) ($sesi->reached_checkpoint_sequence ?? 0),
                'moving_seconds' => $sesi->detikBergerak(),
            ],
        ];
    }

    private function sentuhSinkronPerangkat(Request $request, ?string $paketSlug = null): void
    {
        /** @var MobileApiToken|null $token */
        $token = $request->attributes->get('mobile_api_token');

        if ($token === null && $request->user() !== null) {
            $token = $request->user()->mobileApiTokens()->active()->latest('last_sync_at')->first();
        }

        if ($token === null) {
            return;
        }

        $paket = $token->offline_packs ?? [];

        if ($paketSlug !== null && ! in_array($paketSlug, $paket, true)) {
            $paket[] = $paketSlug;
        }

        $token->forceFill([
            'offline_packs' => array_values($paket),
            'last_sync_at' => now(),
            'last_used_at' => now(),
        ])->saveQuietly();
    }
}

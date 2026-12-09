<?php

namespace Tests\Feature;

use App\Enums\CompletionState;
use App\Enums\HikingSessionStatus;
use App\Enums\TripStatus;
use App\Models\HikeTrackPoint;
use App\Models\HikingHistory;
use App\Models\HikingSession;
use App\Models\Trail;
use App\Models\TripPlan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

/**
 * Jejak pendakian di halaman hasil.
 *
 * Inilah bagian yang membedakan halaman hasil dari sekadar ringkasan: garis yang
 * ditempuh pendaki itu sendiri, bukan garis jalur resmi. Keduanya tidak boleh tertukar,
 * karena jejak yang kebetulan mirip jalur resmi membuat pendaki mengira aplikasi ini
 * memverifikasi bahwa ia berjalan di jalur yang benar, dan ia tidak melakukan itu.
 */
class HikeTrackOnSummaryTest extends TestCase
{
    use RefreshDatabase;

    /**
     * @return array{0: User, 1: TripPlan, 2: HikingSession}
     */
    private function pendakianSelesai(): array
    {
        $user = User::factory()->create();
        $trail = Trail::factory()->easy()->create();

        $trip = TripPlan::factory()->create([
            'user_id' => $user->id,
            'trail_id' => $trail->id,
            'status' => TripStatus::COMPLETED->value,
        ]);

        $sesi = HikingSession::create([
            'trip_plan_id' => $trip->id,
            'user_id' => $user->id,
            'status' => HikingSessionStatus::COMPLETED->value,
            'started_at' => Carbon::parse('2026-09-15 04:00:00'),
            'ended_at' => Carbon::parse('2026-09-15 12:30:00'),
        ]);

        HikingHistory::create([
            'user_id' => $user->id,
            'trip_plan_id' => $trip->id,
            'trail_id' => $trail->id,
            'trip_type' => $trip->trip_type->value,
            'completion_state' => CompletionState::COMPLETED->value,
            'preparation_completion_percent' => 90,
            'completed_at' => now()->subDay(),
        ]);

        return [$user, $trip->fresh(), $sesi];
    }

    /**
     * Trip yang dibatalkan saat sedang berjalan: sesinya tetap ada (TripLifecycle::cancel() tidak
     * menutupnya), tanpa riwayat pendakian.
     *
     * @return array{0: User, 1: TripPlan, 2: HikingSession}
     */
    private function tripBatalSesudahDimulai(): array
    {
        $user = User::factory()->create();
        $trip = TripPlan::factory()->create([
            'user_id' => $user->id,
            'trail_id' => Trail::factory()->easy()->create()->id,
            'status' => TripStatus::CANCELLED->value,
        ]);

        $sesi = HikingSession::create([
            'trip_plan_id' => $trip->id,
            'user_id' => $user->id,
            'status' => HikingSessionStatus::ACTIVE->value,
            'started_at' => Carbon::parse('2026-09-15 04:00:00'),
        ]);

        return [$user, $trip->fresh(), $sesi];
    }

    private function rekamJejak(HikingSession $sesi, int $jumlah = 4): void
    {
        foreach (range(0, $jumlah - 1) as $i) {
            HikeTrackPoint::create([
                'hiking_session_id' => $sesi->id,
                'recorded_at' => Carbon::parse('2026-09-15 04:00:00')->addMinutes($i * 10),
                'latitude' => -7.45 - $i * 0.002,
                'longitude' => 110.44 + $i * 0.002,
                'elevation_m' => 1200 + $i * 100,
            ]);
        }
    }

    private function sumber(): string
    {
        return str_replace("\r\n", "\n", File::get(resource_path('js/pages/Community/HikeSummary.tsx')));
    }

    public function test_the_recorded_track_is_drawn_in_recording_order(): void
    {
        [$user, $trip, $sesi] = $this->pendakianSelesai();
        $this->rekamJejak($sesi);

        $this->actingAs($user)
            ->get(route('history.summary', $trip))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('jejak.geometri.type', 'LineString')
                ->has('jejak.geometri.coordinates', 4)
                // GeoJSON menulis bujur lebih dulu.
                ->where('jejak.geometri.coordinates.0', [110.44, -7.45]));
    }

    /**
     * Jejak dan jalur resmi tidak boleh tertukar: masing-masing punya kartu dan
     * kalimatnya sendiri.
     */
    public function test_the_track_is_never_confused_with_the_official_line(): void
    {
        $sumber = $this->sumber();

        $this->assertStringContainsString('<PetaGaris', $sumber);
        $this->assertStringContainsString('jejak', $sumber);
    }

    /**
     * Pendakian tanpa jejak jauh lebih umum daripada yang berjejak, dan halamannya tetap
     * utuh tanpa menyebut fitur yang tidak dipakai pemiliknya.
     */
    public function test_a_hike_without_a_track_says_nothing_about_tracks(): void
    {
        [$user, $trip] = $this->pendakianSelesai();

        $this->actingAs($user)
            ->get(route('history.summary', $trip))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->where('jejak', null));
    }

    /**
     * Dua titik adalah garis, satu titik bukan. Menggambar satu titik sebagai jejak
     * menyatakan pendaki tidak bergerak sama sekali.
     */
    public function test_a_single_point_is_not_a_track(): void
    {
        [$user, $trip, $sesi] = $this->pendakianSelesai();
        $this->rekamJejak($sesi, jumlah: 1);

        $this->actingAs($user)
            ->get(route('history.summary', $trip))
            ->assertInertia(fn (AssertableInertia $page) => $page->where('jejak', null));
    }

    /**
     * Hak menghapus terjangkau dari tempat jejaknya terlihat: halaman menerima sesi yang
     * tepat, memanggil rute hapus yang sudah ada, dan setelahnya jejaknya hilang tanpa
     * menghapus pendakiannya.
     *
     * Diperbarui untuk ruling W6-6s: id sesi untuk hapus kini dibawa jejakTersimpan, yang ada di
     * kedua varian mulai dari satu titik, bukan jejak (peta, varian selesai dengan dua titik
     * atau lebih). Sesudah hapus, keduanya null.
     *
     * Diubah sisipan W6-P2 dengan alasan (ruling W6-P2h): titik yang dikirim pengirim sesudah
     * halaman dirender juga ada di Memount walau jejakTersimpan saat render null, jadi sesi yang
     * dihapus adalah jejakTersimpan.sesi atau, tanpa itu, sesiId pendakian ini.
     */
    public function test_the_track_can_be_deleted_from_where_it_is_shown(): void
    {
        [$user, $trip, $sesi] = $this->pendakianSelesai();
        $this->rekamJejak($sesi);
        $halaman = route('history.summary', $trip);

        $this->actingAs($user)->get($halaman)->assertInertia(fn (AssertableInertia $page) => $page
            ->has('jejak.geometri')
            ->where('jejakTersimpan.sesi', $sesi->id));
        $this->assertStringContainsString('destroy.url(', $this->sumber());

        $this->actingAs($user)->from($halaman)->delete(route('hike.track.destroy', $sesi))->assertRedirect($halaman);

        $this->assertSame(0, HikeTrackPoint::where('hiking_session_id', $sesi->id)->count());
        $this->assertNotNull($trip->fresh()->history, 'Pendakiannya sendiri tetap tersimpan.');

        $this->actingAs($user)->get($halaman)->assertInertia(fn (AssertableInertia $page) => $page
            ->where('jejak', null)
            ->where('jejakTersimpan', null)
            ->where('flash.status', 'Jejak pendakian dihapus.'));
    }

    /**
     * Ruling W6-6s (B-2): varian selesai dengan SATU titik tidak menggambar peta (satu titik
     * bukan garis), tetapi jejak yang tersimpan tetap dapat dihapus.
     */
    public function test_a_finished_hike_with_one_point_offers_deletion_without_a_map(): void
    {
        [$user, $trip, $sesi] = $this->pendakianSelesai();
        $this->rekamJejak($sesi, jumlah: 1);

        $this->actingAs($user)->get(route('history.summary', $trip))->assertInertia(fn (AssertableInertia $page) => $page
            ->where('jejak', null)
            ->where('jejakTersimpan', ['sesi' => $sesi->id]));
    }

    /**
     * Ruling W6-6s (B-2): trip yang dibatalkan sesudah dimulai, dengan rekam jejak menyala,
     * menyimpan titiknya (TripLifecycle::cancel() tidak menyentuh sesi). Ringkasan varian batal
     * menawarkan hapus mulai dari satu titik, dengan id sesi saja: tidak ada koordinat di props
     * (minimisasi data), juga ketika titiknya cukup untuk sebuah garis.
     */
    public function test_a_cancelled_trip_with_track_points_offers_deletion_without_coordinates(): void
    {
        [$user, $trip, $sesi] = $this->tripBatalSesudahDimulai();
        $this->rekamJejak($sesi, jumlah: 1);

        $this->actingAs($user)->get(route('history.summary', $trip))->assertInertia(fn (AssertableInertia $page) => $page
            ->where('varian', 'batal')
            ->where('jejak', null)
            ->where('jejakTersimpan', ['sesi' => $sesi->id]));

        HikeTrackPoint::where('hiking_session_id', $sesi->id)->delete();
        $this->rekamJejak($sesi, jumlah: 3);
        $respons = $this->actingAs($user)->get(route('history.summary', $trip));
        $respons->assertInertia(fn (AssertableInertia $page) => $page
            ->where('jejak', null)
            ->where('jejakTersimpan', ['sesi' => $sesi->id]));

        $props = json_encode($respons->viewData('page')['props']);
        $this->assertStringNotContainsString('110.44', $props, 'Bujur titik jejak tidak ikut terkirim.');
        $this->assertStringNotContainsString('-7.45', $props, 'Lintang titik jejak tidak ikut terkirim.');
    }

    /**
     * Ruling W6-6s: tanpa titik tersimpan, varian batal tidak menyebut jejak sama sekali.
     */
    public function test_a_cancelled_trip_without_track_points_says_nothing_about_tracks(): void
    {
        [$user, $trip] = $this->tripBatalSesudahDimulai();

        $this->actingAs($user)->get(route('history.summary', $trip))->assertInertia(fn (AssertableInertia $page) => $page
            ->where('jejak', null)
            ->where('jejakTersimpan', null));
    }

    /**
     * Ruling W6-6s: jejak trip yang dibatalkan dapat dihapus pemiliknya lewat rute
     * hike.track.destroy yang sudah ada; pendaki lain tetap 403 dan titiknya utuh.
     */
    public function test_the_track_of_a_cancelled_trip_can_be_deleted_by_its_owner_only(): void
    {
        [$user, $trip, $sesi] = $this->tripBatalSesudahDimulai();
        $this->rekamJejak($sesi, jumlah: 3);
        $halaman = route('history.summary', $trip);

        $this->actingAs(User::factory()->create())->delete(route('hike.track.destroy', $sesi))->assertForbidden();
        $this->assertSame(3, HikeTrackPoint::where('hiking_session_id', $sesi->id)->count());

        $this->actingAs($user)->from($halaman)->delete(route('hike.track.destroy', $sesi))->assertRedirect($halaman);
        $this->assertSame(0, HikeTrackPoint::where('hiking_session_id', $sesi->id)->count());

        $this->actingAs($user)->get($halaman)->assertInertia(fn (AssertableInertia $page) => $page
            ->where('jejakTersimpan', null)
            ->where('flash.status', 'Jejak pendakian dihapus.'));
    }

    /**
     * Ruling W6-6s: tanpa peta, ringkasan menulis kalimat persis beserta tombol "Hapus jejak ini",
     * di kedua varian (cabang jejakTersimpan sesudah cabang peta). Hapus melepas tombolnya sendiri,
     * jadi onFinish memindah fokus ke kabar halaman yang tetap terpasang (berhasil) atau kembali
     * ke tombolnya (gagal); kabar halaman membawa fokusTerlihat.
     */
    public function test_without_a_map_the_summary_names_the_stored_track_and_offers_deletion(): void
    {
        $sumber = $this->sumber();

        $this->assertStringContainsString('jejakTersimpan', $sumber);
        $this->assertStringContainsString('Hapus jejak', $sumber);
    }

    public function test_the_device_track_is_deleted_before_the_server_track(): void
    {
        $sumber = $this->sumber();

        $this->assertStringContainsString('destroy.url(', $sumber);
        $this->assertStringContainsString('hapusJejak', $sumber);
    }

    public function test_the_device_row_is_an_always_mounted_status_and_focus_target(): void
    {
        $sumber = $this->sumber();

        $this->assertStringContainsString('jejakTersimpan', $sumber);
        $this->assertStringContainsString('role="status"', $sumber);
    }

    public function test_another_hiker_can_neither_see_nor_delete_the_track(): void
    {
        [, $trip, $sesi] = $this->pendakianSelesai();
        $this->rekamJejak($sesi);
        $orangLain = User::factory()->create();

        $this->actingAs($orangLain)->get(route('history.summary', $trip))->assertForbidden();
        $this->actingAs($orangLain)->delete(route('hike.track.destroy', $sesi))->assertForbidden();

        $this->assertSame(4, HikeTrackPoint::where('hiking_session_id', $sesi->id)->count());
    }
}

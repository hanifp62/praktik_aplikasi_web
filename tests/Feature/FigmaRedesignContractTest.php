<?php

namespace Tests\Feature;

use App\Enums\CompletionState;
use App\Enums\ModerationStatus;
use App\Enums\OfficialStatusValue;
use App\Enums\StatusScope;
use App\Enums\TripType;
use App\Models\HikingHistory;
use App\Models\Mountain;
use App\Models\OfficialStatus;
use App\Models\Trail;
use App\Models\TrailConditionReport;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

/**
 * Kontrak rombak desain Figma v4 (MEMOUNT.zip: Fase W1 sampai W5).
 *
 * Memastikan halaman publik baru (/jelajah, /data-resmi, /aplikasi-mobile), lapisan peta
 * satelit beserta CSP-nya, kartu ringkasan profil & aktivitas terakhir di Beranda, dan
 * pemisahan data berumur pendek (§94, §95) bekerja utuh.
 */
class FigmaRedesignContractTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_explore_renders_published_trails_and_hides_volatile_status_and_personal_data(): void
    {
        $gunung = Mountain::factory()->create(['name' => 'Merbabu', 'province' => 'Jawa Tengah', 'elevation_mdpl' => 3145]);
        $camping = Trail::factory()->published()->easy()->for($gunung)->create([
            'name' => 'Jalur Selo',
            'camping_available' => true,
            'estimated_duration_minutes' => 900,
        ]);
        $tektok = Trail::factory()->published()->easy()->for($gunung)->create([
            'name' => 'Jalur Suwanting Kilat',
            'camping_available' => false,
            'estimated_duration_minutes' => 360,
        ]);
        Trail::factory()->unpublished()->for($gunung)->create(['name' => 'Jalur Draf']);

        OfficialStatus::create([
            'statusable_type' => (new Trail)->getMorphClass(),
            'statusable_id' => $camping->id,
            'scope' => StatusScope::TRAIL->value,
            'status' => OfficialStatusValue::CLOSED->value,
            'source' => 'Balai TN Merbabu',
            'effective_at' => now()->subHour(),
        ]);

        TrailConditionReport::factory()->for($camping)->create([
            'user_id' => User::factory()->create(['name' => 'Siti Pelapor'])->id,
            'moderation_status' => ModerationStatus::APPROVED->value,
            'note' => 'Pos 2 becek berat.',
        ]);

        $respons = $this->get('/jelajah')->assertOk();
        $respons->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Public/Explore')
            ->has('jalur', 2)
            ->where('saringan.lapisan', 'satelit'));

        $isi = $respons->getContent();
        $this->assertStringNotContainsString('Jalur Draf', $isi);
        $this->assertStringNotContainsString('Balai TN Merbabu', $isi);
        $this->assertStringNotContainsString('Siti Pelapor', $isi);
        $this->assertStringNotContainsString('Pos 2 becek berat.', $isi);

        $this->get('/jelajah?gaya=CAMPING&lapisan=topografi')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Public/Explore')
            ->has('jalur', 1)
            ->where('jalur.0.nama', 'Jalur Selo')
            ->where('saringan.lapisan', 'topografi'));

        $this->get('/jelajah?q=suwanting&kecocokan=COCOK')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Public/Explore')
            ->has('jalur', 1)
            ->where('jalur.0.nama', $tektok->name)
            ->where('saringan.kecocokanDiminta', 'Cocok'));

        $this->get('/jelajah?q=jawa%20tengah')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Public/Explore')
            ->has('jalur', 2));
    }

    public function test_quick_filter_pills_and_visual_contracts_avoid_regressions(): void
    {
        $jelajah = file_get_contents(resource_path('js/pages/Trails/Index.tsx')) ?: '';
        $this->assertStringContainsString('kecocokan: null, jenis: null', $jelajah);
        $this->assertStringNotContainsString('kecocokan: [], jenis: []', $jelajah);

        $trailPublik = file_get_contents(resource_path('views/public/trail.blade.php')) ?: '';
        $this->assertStringNotContainsString('bg-surface-inverse', $trailPublik);

        $visual = file_get_contents(resource_path('js/components/ui/VisualGunung.tsx')) ?: '';
        $this->assertStringContainsString('bentuk.awalY', $visual);
        $this->assertStringContainsString('bentuk.akhirY', $visual);

        $petaJelajah = file_get_contents(resource_path('js/components/trails/PetaJelajah.tsx')) ?: '';
        $this->assertStringContainsString('sudahDipaskan.current = false;', $petaJelajah);
    }

    public function test_public_data_resmi_and_aplikasi_mobile_pages_are_accessible(): void
    {
        $this->get('/data-resmi')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Public/DataResmi'));

        $this->get('/aplikasi-mobile')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page->component('Public/AplikasiMobile'));
    }

    public function test_satellite_tile_host_is_shared_to_inertia_and_allowed_by_csp(): void
    {
        config()->set('hiking.map.satellite_tiles', ['https://satelit.contoh.test/tile/{z}/{y}/{x}']);

        $respons = $this->get('/jelajah')->assertOk();
        $csp = (string) $respons->headers->get('Content-Security-Policy');

        $this->assertStringContainsString('https://satelit.contoh.test', $csp);
        $respons->assertInertia(fn (AssertableInertia $page) => $page
            ->where('peta.satelliteTiles.0', 'https://satelit.contoh.test/tile/{z}/{y}/{x}'));
    }

    public function test_dashboard_provides_profile_summary_and_recent_completed_activity(): void
    {
        $user = User::factory()->create();
        $user->profile()->create(['experience_level' => 'INTERMEDIATE', 'completed_at' => now()]);
        $gunung = Mountain::factory()->create(['name' => 'Gede', 'province' => 'Jawa Barat']);
        $jalur = Trail::factory()->published()->easy()->for($gunung)->create([
            'name' => 'Gede via Putri',
            'distance_km' => 11.4,
            'elevation_gain_m' => 1520,
        ]);

        HikingHistory::create([
            'user_id' => $user->id,
            'trail_id' => $jalur->id,
            'trip_type' => TripType::CAMPING->value,
            'completion_state' => CompletionState::COMPLETED->value,
            'recorded_gain_m' => 1520,
            'recorded_distance_m' => 11400,
            'recorded_moving_minutes' => 390,
            'completed_at' => now()->subDays(3),
        ]);

        $this->actingAs($user)->get(route('dashboard'))->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Dashboard')
            ->where('profilRingkas.level', 'Menengah')
            ->where('profilRingkas.totalPendakian', 1)
            ->where('profilRingkas.totalTanjakanM', 1520)
            ->has('aktivitasTerakhir', 1)
            ->where('aktivitasTerakhir.0.namaJalur', 'Gede via Putri'));
    }
}

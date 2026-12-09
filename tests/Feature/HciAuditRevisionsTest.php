<?php

namespace Tests\Feature;

use App\Enums\ExperienceLevel;
use App\Enums\InterestRegion;
use App\Enums\NavigationExperience;
use App\Enums\TechnicalDemand;
use App\Enums\TripType;
use App\Models\Mountain;
use App\Models\Trail;
use App\Models\User;
use App\Services\ConsiderationService;
use App\Services\TrailFitService;
use App\Services\Trails\HalamanJelajah;
use App\Services\Trails\TrailSearch;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Tests\TestCase;

/**
 * Uji regresi untuk revisi audit HCI, UI/UX, preferensi rekomendasi, katalog multi-banding,
 * pengalih tema ringkas, dan SEO teknis.
 */
class HciAuditRevisionsTest extends TestCase
{
    use RefreshDatabase;

    public function test_ghost_buttons_have_visible_border_and_surface_fill_in_react_and_blade(): void
    {
        $react = File::get(resource_path('js/components/ui/Button.tsx'));
        $blade = File::get(resource_path('views/components/ui/button.blade.php'));
        $gaya = File::get(resource_path('js/components/ui/gaya.ts'));

        $this->assertStringContainsString("ghost: 'border border-control bg-surface-sunken text-brand-ink", $react);
        $this->assertStringContainsString("'ghost' => 'border border-control bg-surface-sunken text-brand-ink", $blade);
        $this->assertStringContainsString('export const tombolTautan =', $gaya);
        $this->assertStringContainsString('border border-control bg-surface-sunken', $gaya);
    }

    public function test_updating_hiking_preferences_automatically_aligns_province_mountain_and_kawasan(): void
    {
        $user = User::factory()->create();
        $rinjani = Mountain::factory()->create([
            'name' => 'Gunung Rinjani',
            'province' => 'Nusa Tenggara Barat',
            'region' => 'Nusa Tenggara Barat',
        ]);

        // Memilih gunung tujuan tanpa mengisi daerah utama: daerah & kawasan otomatis diselaraskan.
        $this->actingAs($user)
            ->put('/profile/preferensi-jelajah', [
                'region_preference' => '',
                'interest_regions' => [],
                'preferred_trip_type' => TripType::CAMPING->value,
                'preferred_duration' => null,
                'target_mountain_id' => $rinjani->id,
            ])
            ->assertRedirect(route('profile'));

        $user->refresh()->load(['profile', 'preference']);

        $this->assertSame('Nusa Tenggara Barat', $user->profile?->region_preference);
        $this->assertSame('Nusa Tenggara Barat', $user->preference?->region_preference);
        $this->assertSame($rinjani->id, $user->preference?->target_mountain_id);
        $this->assertContains(InterestRegion::BALI_NUSA_TENGGARA->value, $user->preference?->interest_regions ?? []);
    }

    public function test_explore_and_dashboard_recommendations_prioritize_target_mountain_and_region_within_fit_tier(): void
    {
        $user = User::factory()->create();
        $user->profile()->create([
            'experience_level' => ExperienceLevel::INTERMEDIATE->value,
            'region_preference' => 'Bali',
            'onboarding_completed_at' => now(),
        ]);
        $user->experience()->create([
            'highest_elevation_gain_m' => 1500,
            'longest_duration_hours' => 10,
            'terrain_experience' => TechnicalDemand::MODERATE->value,
            'navigation_experience' => NavigationExperience::COMPETENT->value,
        ]);

        $jawa = Mountain::factory()->create(['name' => 'Gunung Andong', 'province' => 'Jawa Tengah']);
        $bali = Mountain::factory()->create(['name' => 'Gunung Batur', 'province' => 'Bali']);

        $user->preference()->create([
            'region_preference' => 'Bali',
            'interest_regions' => [InterestRegion::BALI_NUSA_TENGGARA->value],
            'preferred_trip_type' => TripType::TEKTOK->value,
            'target_mountain_id' => $bali->id,
        ]);

        $jalurJawa = Trail::factory()->for($jawa)->published()->easy()->create([
            'name' => 'A Jalur Sawit',
            'distance_km' => 4.0,
            'elevation_gain_m' => 500,
            'estimated_duration_minutes' => 180,
            'camping_available' => false,
        ]);
        $jalurBali = Trail::factory()->for($bali)->published()->easy()->create([
            'name' => 'Z Jalur Toya Bungkah',
            'distance_km' => 4.2,
            'elevation_gain_m' => 520,
            'estimated_duration_minutes' => 190,
            'camping_available' => false,
        ]);

        // Meski abjad "Z" sesudah "A", target gunung & daerah pilihan diprioritaskan lebih dulu di Jelajah.
        $props = app(HalamanJelajah::class)->props(TrailSearch::dariInput([]), $user, request());
        $this->assertSame($jalurBali->id, $props['trails']['data'][0]['id']);
        $this->assertSame('Gunung tujuan', $props['trails']['data'][0]['cocokPreferensi']);

        // Dan TrailFitService::teratas() juga memprioritaskan gunung tujuan di tingkat Cocok yang sama.
        $koleksi = Trail::query()->whereKey([$jalurJawa->id, $jalurBali->id])->with('mountain')->get();
        $teratas = app(TrailFitService::class)->teratas($user, $koleksi, 2);
        $this->assertSame([$jalurBali->id, $jalurJawa->id], array_keys($teratas));
    }

    public function test_compare_catalog_endpoint_lists_published_trails_with_saved_first_and_hides_drafts(): void
    {
        $user = User::factory()->create();
        $mA = Mountain::factory()->create(['name' => 'Gunung Arjuno', 'province' => 'Jawa Timur']);
        $mB = Mountain::factory()->create(['name' => 'Gunung Batur', 'province' => 'Bali']);

        $terbitA = Trail::factory()->for($mA)->published()->create(['name' => 'Jalur Tretes']);
        $terbitB = Trail::factory()->for($mB)->published()->create(['name' => 'Jalur Toya Bungkah']);
        $draf = Trail::factory()->for($mA)->unpublished()->create(['name' => 'Jalur Draf Internal']);

        app(ConsiderationService::class)->toggle($user, $terbitB);

        $this->getJson(route('trails.compare.katalog'))->assertUnauthorized();

        $res = $this->actingAs($user)
            ->getJson(route('trails.compare.katalog'))
            ->assertOk();

        $ids = array_column($res->json('data'), 'id');
        $this->assertSame([$terbitB->id, $terbitA->id], $ids);
        $this->assertNotContains($draf->id, $ids);
        $this->assertTrue($res->json('data.0.tersimpan'));
        $this->assertFalse($res->json('data.1.tersimpan'));
        $this->assertSame(['Bali', 'Jawa Timur'], $res->json('provinsi'));
    }

    public function test_public_pages_and_sitemap_emit_complete_seo_metadata_and_private_pages_are_noindex(): void
    {
        $this->get('/')
            ->assertOk()
            ->assertSee('<link rel="canonical"', escape: false)
            ->assertSee('"@type":"WebSite"', escape: false);

        $this->get('/jelajah')
            ->assertOk()
            ->assertSee('<link rel="canonical" href="'.url('/jelajah').'"', escape: false);

        $this->get('/sitemap.xml')
            ->assertOk()
            ->assertSee(route('public.explore'), escape: false)
            ->assertSee(route('public.data-resmi'), escape: false)
            ->assertSee(route('public.mobile-app'), escape: false);

        $user = User::factory()->create();
        $this->actingAs($user)
            ->get('/dashboard')
            ->assertOk()
            ->assertSee('<meta name="robots" content="noindex, nofollow">', escape: false);
    }
}

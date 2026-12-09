<?php

namespace Tests\Feature;

use App\Enums\ExperienceLevel;
use App\Models\MobileApiToken;
use App\Models\Mountain;
use App\Models\Trail;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class UnifiedExploreAndPreferencesTest extends TestCase
{
    use RefreshDatabase;

    public function test_tektok_and_camping_filters_separate_trails_consistently_across_public_auth_and_mobile(): void
    {
        $jateng = Mountain::factory()->create(['name' => 'Gunung Prau', 'province' => 'Jawa Tengah', 'region' => 'Jawa Tengah']);
        $jatim = Mountain::factory()->create(['name' => 'Gunung Arjuno', 'province' => 'Jawa Timur', 'region' => 'Jawa Timur']);

        // Jalur Tektok (durasi 4 jam, walau area kemah ada tetap masuk kategori Tektok <= 8 jam)
        Trail::factory()->published()->easy()->for($jateng)->create([
            'name' => 'Jalur Patak Banteng',
            'slug' => 'gunung-prau-jalur-patak-banteng',
            'estimated_duration_minutes' => 240,
            'camping_available' => true,
        ]);

        // Jalur Camping (durasi 11 jam, bermalam)
        Trail::factory()->published()->for($jatim)->create([
            'name' => 'Jalur Tretes',
            'slug' => 'jalur-tretes-gunung-arjuno',
            'estimated_duration_minutes' => 660,
            'camping_available' => true,
        ]);

        // 1. Jelajah publik (/jelajah)
        $this->get('/jelajah')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
            ->has('jalur', 2)
            ->where('daftarWilayah', ['Jawa Tengah', 'Jawa Timur']));

        $this->get('/jelajah?gaya=TEKTOK')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
            ->has('jalur', 1)
            ->where('jalur.0.nama', 'Jalur Patak Banteng')
            ->where('jalur.0.gaya', 'Tektok'));

        $this->get('/jelajah?gaya=CAMPING')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
            ->has('jalur', 1)
            ->where('jalur.0.nama', 'Jalur Tretes')
            ->where('jalur.0.gaya', 'Camping'));

        $this->get('/jelajah?region=Jawa%20Timur')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
            ->has('jalur', 1)
            ->where('jalur.0.nama', 'Jalur Tretes'));

        // 2. Jelajah terautentikasi (/trails)
        $user = User::factory()->create();
        $user->profile()->create(['experience_level' => ExperienceLevel::BEGINNER->value, 'completed_at' => now()]);

        $this->actingAs($user)->get('/trails?jenis=TEKTOK')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
            ->has('trails.data', 1)
            ->where('trails.data.0.name', 'Jalur Patak Banteng')
            ->where('trails.data.0.gaya', 'Tektok')
            ->has('trails.data.0.panduanPemula')
            ->has('trails.data.0.rencanaUrl'));

        $this->actingAs($user)->get('/trails?jenis=CAMPING')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
            ->has('trails.data', 1)
            ->where('trails.data.0.name', 'Jalur Tretes')
            ->where('trails.data.0.gaya', 'Camping'));

        $this->actingAs($user)->get('/trails?region=Jawa%20Timur')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
            ->has('trails.data', 1)
            ->where('trails.data.0.name', 'Jalur Tretes'));

        // 3. Mobile API (/api/v1/mobile/trails)
        $plain = MobileApiToken::issueFor($user, 'Uji Mobile', 'android')['plainText'];

        $this->withToken($plain)->getJson('/api/v1/mobile/trails?gaya=TEKTOK')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Jalur Patak Banteng')
            ->assertJsonPath('data.0.trip_style', 'Tektok');

        $this->withToken($plain)->getJson('/api/v1/mobile/trails?gaya=CAMPING')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Jalur Tretes')
            ->assertJsonPath('data.0.trip_style', 'Camping');

        $this->withToken($plain)->getJson('/api/v1/mobile/trails?region=Jawa%20Timur')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Jalur Tretes');
    }

    public function test_hiker_can_change_region_and_target_mountain_preferences_after_onboarding(): void
    {
        $rinjani = Mountain::factory()->create([
            'name' => 'Gunung Rinjani',
            'province' => 'Nusa Tenggara Barat',
            'region' => 'Nusa Tenggara Barat',
        ]);
        Trail::factory()->published()->for($rinjani)->create([
            'name' => 'Jalur Sembalun',
            'slug' => 'jalur-sembalun-gunung-rinjani',
        ]);

        $user = User::factory()->create();
        $user->profile()->create([
            'experience_level' => ExperienceLevel::INTERMEDIATE->value,
            'region_preference' => 'Jawa Barat',
            'completed_at' => now(),
        ]);

        $this->actingAs($user)
            ->put(route('profile.hiking-preferences'), [
                'region_preference' => 'Nusa Tenggara Barat',
                'interest_regions' => ['BALI_NUSA_TENGGARA'],
                'preferred_trip_type' => 'CAMPING',
                'preferred_duration' => 'THREE_PLUS_DAY',
                'target_mountain_id' => $rinjani->id,
            ])
            ->assertSessionHasNoErrors()
            ->assertRedirect(route('profile'));

        $user->refresh();
        $this->assertSame('Nusa Tenggara Barat', $user->profile->region_preference);
        $this->assertSame('Nusa Tenggara Barat', $user->preference->region_preference);
        $this->assertSame(['BALI_NUSA_TENGGARA'], $user->preference->interest_regions);
        $this->assertSame($rinjani->id, $user->preference->target_mountain_id);

        $this->actingAs($user)->get('/trails')->assertOk()->assertInertia(fn (AssertableInertia $page) => $page
            ->where('preferensiWilayah', 'Nusa Tenggara Barat')
            ->where('targetGunung.nama', 'Gunung Rinjani'));
    }

    public function test_mobile_reserved_tab_slug_redirects_cleanly_and_unknown_api_slug_returns_localized_404(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get('/mobile/jalur/jelajah')
            ->assertRedirect(route('mobile.explore'));

        $this->actingAs($user)
            ->get('/mobile/jalur/beranda')
            ->assertRedirect(route('mobile.home'));

        $plain = MobileApiToken::issueFor($user, 'Uji Mobile', 'android')['plainText'];

        $this->withToken($plain)
            ->getJson('/api/v1/mobile/trails/slug-tidak-ada')
            ->assertNotFound()
            ->assertJsonPath('message', 'Jalur yang diminta tidak ditemukan atau belum terbit.');
    }
}

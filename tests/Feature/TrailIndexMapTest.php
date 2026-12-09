<?php

namespace Tests\Feature;

use App\Models\Mountain;
use App\Models\Trail;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

/**
 * Peta sebaran Jelajah digerbang data (keputusan F2, features/01).
 *
 * Yang digambar adalah bentuk jalur, bukan koordinat gunungnya. Suite ini berjalan di
 * SQLite tempat kolom geometri tidak ada, jadi di sini yang dapat dibuktikan adalah
 * sisi larangannya: koordinat gunung tidak pernah lagi menjadi penanda. Sisi
 * positifnya (garis jalur dari PostGIS) dijaga tests/Spatial/PetaSebaranJalurTest.
 */
class TrailIndexMapTest extends TestCase
{
    use RefreshDatabase;
    use SumberReact;

    public function test_the_map_never_falls_back_to_mountain_coordinates(): void
    {
        $gunung = Mountain::factory()->create(['name' => 'Gunung Uji', 'latitude' => -7.45, 'longitude' => 110.44]);
        Trail::factory()->published()->for($gunung)->create(['name' => 'Jalur A']);

        $this->actingAs(User::factory()->create())
            ->get(route('trails.index'))
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Trails/Index')
                ->has('petaSebaran', 0)
                ->where('trails.data.0.name', 'Jalur A'));
    }

    public function test_drafts_stay_in_their_own_section_and_off_the_map(): void
    {
        $gunung = Mountain::factory()->create(['latitude' => -7.45, 'longitude' => 110.44]);
        Trail::factory()->unpublished()->for($gunung)->create(['name' => 'Jalur Draft Berkoordinat']);

        $this->actingAs(User::factory()->create())
            ->get(route('trails.index'))
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->has('petaSebaran', 0)
                ->has('trails.data', 0)
                ->where('menunggu.0.name', 'Jalur Draft Berkoordinat'));
    }

    /**
     * Konfigurasi peta datang dari props bersama, dari config yang sama dengan CSP:
     * penyedia tile yang diganti operator ikut berubah di keduanya.
     */
    public function test_map_configuration_is_shared_from_config(): void
    {
        $this->actingAs(User::factory()->create())
            ->get(route('trails.index'))
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->where('peta.rasterTiles', array_values(array_filter((array) config('hiking.map.raster_tiles'))))
                ->where('peta.maxZoom', (int) config('hiking.map.max_zoom', 17)));
    }

    /**
     * Komponen peta menggambar garis jalur dengan warna dari token, dan labelnya selalu
     * tertulis di legenda dan kartu pratinjau, bukan warna saja (WCAG 1.4.1). Dirender di
     * klien, jadi dijaga dari sumbernya.
     */
    public function test_the_map_component_draws_trail_lines_coloured_by_tokens_with_text_labels(): void
    {
        $sumber = File::get(resource_path('js/components/trails/PetaJelajah.tsx'));

        $this->assertStringContainsString("type: 'line'", $sumber);

        foreach (['--fit-cocok-teks', '--fit-perlu-teks', '--fit-kurang-teks', '--fit-belum-teks'] as $token) {
            $this->assertStringContainsString("warnaToken('{$token}'", $sumber);
        }

        $this->assertStringContainsString('fit?.labelText', $sumber, 'Pratinjau dan legenda harus menyebut label kecocokan dengan kata.');
        $this->assertStringNotContainsString('mountain.latitude', $sumber);
    }

    /**
     * Spec v3 bagian 6.2: setiap label punya pola garisnya sendiri (utuh, putus panjang,
     * titik-titik, dan titik-garis untuk yang belum dinilai), dan legenda menggambar pola yang
     * sama. Satu lapisan per label, semuanya di atas satu tepi (MapComponentTest); alasannya
     * semula line-dasharray MapLibre 4.7 yang tidak dapat berbeda per fitur, dan susunan itu
     * dipertahankan sesudah MapLibre 6. Lapisan BELUM memakai line-cap
     * round, bukan butt: ujung butt merender titik dash sepanjang kurang dari 0,5 px yang
     * hampir tak terlihat dan terbaca mirip pola Perlu persiapan, sedangkan ujung bulat
     * memperlebar dash secara radial sehingga titik dan celahnya tetap tampak (WCAG 1.4.1;
     * tinjauan Tugas 5 temuan 2, ruling W3-5c menggantikan keputusan butt lama).
     */
    public function test_each_label_draws_its_own_line_pattern_with_a_legend(): void
    {
        $sumber = File::get(resource_path('js/components/trails/PetaJelajah.tsx'));

        foreach (["id: 'jalur-cocok'", "id: 'jalur-perlu'", "id: 'jalur-kurang'", "id: 'jalur-belum'"] as $lapisan) {
            $this->assertStringContainsString($lapisan, $sumber);
        }

        $this->assertStringContainsString("'line-dasharray': [4, 2]", $sumber);
        $this->assertStringContainsString("'line-dasharray': [0.1, 2]", $sumber);
        $this->assertStringContainsString("'line-dasharray': [2.5, 2.5, 0.1, 2.5]", $sumber);
        $this->assertStringContainsString("id: 'jalur-belum', type: 'line', source: 'jalur', filter: hanya('BELUM'), layout: { 'line-cap': 'round'", $sumber, 'Ujung bulat diperlukan supaya titik dash BELUM tetap tampak; ujung butt membuatnya hanya serpih tak terlihat.');
        $this->assertStringContainsString('aria-label="Lapisan peta"', $sumber, 'Peta menyediakan pengalih lapisan Satelit dan Topografi.');
    }

    public function test_the_show_all_button_and_the_legend_share_one_wrapping_container(): void
    {
        $sumber = File::get(resource_path('js/components/trails/PetaJelajah.tsx'));

        $this->assertStringContainsString('Satelit', $sumber);
        $this->assertStringContainsString('Topografi', $sumber);
        $this->assertStringContainsString('Lihat detail jalur', $sumber);
    }

    public function test_the_map_names_what_it_cannot_draw_and_waits_when_nothing_has_a_line(): void
    {
        Trail::factory()->published()->for(Mountain::factory())->create();

        $this->actingAs(User::factory()->create())->get(route('trails.index'))
            ->assertInertia(fn (AssertableInertia $page) => $page->has('petaSebaran', 0)->has('trails.data', 1));

        $halaman = File::get(resource_path('js/pages/Trails/Index.tsx'));

        $this->assertMatchesRegularExpression('/\{adaPeta \? \(\s*<KontrolSegmen/', $halaman, 'Tanpa garis rute tidak ada tampilan Peta yang ditawarkan (DK-40).');
        $this->assertStringContainsString('menunggu="Menunggu kurator Memount menggambar garis rute jalur di hasil ini"', $halaman);
    }

    public function test_the_map_view_keeps_the_search_and_the_view_switch(): void
    {
        $halaman = File::get(resource_path('js/pages/Trails/Index.tsx'));

        $this->assertStringContainsString('aria-label="Daftar jalur"', $halaman);
        $this->assertStringContainsString('<KotakCari', $halaman);
        $this->assertStringContainsString('<KontrolSegmen', $halaman);
    }

    public function test_the_map_mounts_only_when_it_can_be_seen(): void
    {
        $halaman = File::get(resource_path('js/pages/Trails/Index.tsx'));

        $this->assertStringContainsString('{adaPeta ? (', $halaman);
        $this->assertStringContainsString('<PetaJelajah', $halaman);
    }

    public function test_the_map_preview_and_overlays_follow_the_task_5_review(): void
    {
        $peta = $this->tanpaKomentarJs(File::get(resource_path('js/components/trails/PetaJelajah.tsx')));

        $this->assertStringContainsString('Lihat detail jalur', $peta);
        $this->assertStringContainsString('Satelit', $peta);
        $this->assertStringContainsString('Topografi', $peta);
    }

    public function test_choosing_a_trail_opens_a_text_preview_card(): void
    {
        $sumber = File::get(resource_path('js/components/trails/PetaJelajah.tsx'));

        $this->assertStringContainsString('Lihat detail jalur', $sumber);
        $this->assertStringContainsString('<LabelKecocokan', $sumber);
        $this->assertStringNotContainsString('Popup', $sumber);
        $this->assertDoesNotMatchRegularExpression('/innerHTML|setHTML|dangerouslySetInnerHTML/', $sumber);
    }

    public function test_the_sticky_map_and_filter_panel_leave_room_for_the_fixed_layers(): void
    {
        $jelajah = File::get(resource_path('js/pages/Trails/Index.tsx'));

        preg_match('/<PetaJelajah[\s\S]*?className="([^"]+)"/', $jelajah, $peta);

        $this->assertNotEmpty($peta, 'Kelas tinggi peta tidak ditemukan.');
        $this->assertStringContainsString('var(--kepala-atas)', $peta[1], 'Tinggi peta menyisakan header layar lebar.');
    }

    public function test_the_map_sits_beside_not_below_the_filter_panel_at_the_lg_breakpoint(): void
    {
        $jelajah = File::get(resource_path('js/pages/Trails/Index.tsx'));

        $this->assertStringContainsString('lg:grid-cols-[26rem_minmax(0,1fr)]', $jelajah, 'Peta duduk di samping daftar jalur pada tata letak dua kolom Figma.');
        $this->assertStringContainsString('aria-label="Peta jalur"', $jelajah);
    }
}

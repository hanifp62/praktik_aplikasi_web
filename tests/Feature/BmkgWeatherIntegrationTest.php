<?php

namespace Tests\Feature;

use App\Models\Mountain;
use App\Models\Trail;
use App\Services\WeatherService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class BmkgWeatherIntegrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_bmkg_weather_refresh_persists_snapshots_and_serves_mobile_weather_endpoint(): void
    {
        $gunung = Mountain::factory()->create([
            'name' => 'Gunung Gede',
            'slug' => 'gede',
            'province' => 'Jawa Barat',
        ]);
        $trail = Trail::factory()->published()->for($gunung)->create([
            'name' => 'Gede via Cibodas',
            'slug' => 'gede-via-cibodas',
            'weather_adm4_code' => '32.03.28.2003',
            'weather_reference_area' => 'Ciloto, Cipanas',
        ]);

        Http::fake([
            'https://api.bmkg.go.id/publik/prakiraan-cuaca*' => Http::response([
                'lokasi' => [
                    'adm4' => '32.03.28.2003',
                    'desa' => 'Ciloto',
                    'kecamatan' => 'Cipanas',
                ],
                'data' => [
                    [
                        'cuaca' => [
                            [
                                [
                                    'utc_datetime' => now()->addHours(3)->utc()->format('Y-m-d H:i:s'),
                                    'local_datetime' => now()->addHours(3)->setTimezone('Asia/Jakarta')->format('Y-m-d H:i:s'),
                                    't' => 17,
                                    'hu' => 84,
                                    'weather_desc' => 'Berawan Tebal',
                                    'ws' => 9.5,
                                    'wd' => 'SW',
                                ],
                                [
                                    'utc_datetime' => now()->addHours(6)->utc()->format('Y-m-d H:i:s'),
                                    'local_datetime' => now()->addHours(6)->setTimezone('Asia/Jakarta')->format('Y-m-d H:i:s'),
                                    't' => 15,
                                    'hu' => 90,
                                    'weather_desc' => 'Hujan Ringan',
                                    'ws' => 12.0,
                                    'wd' => 'W',
                                ],
                            ],
                        ],
                    ],
                ],
            ], 200),
        ]);

        $stored = app(WeatherService::class)->refreshForTrail($trail);
        $this->assertSame(2, $stored);

        $this->getJson('/api/v1/mobile/weather/gede-via-cibodas')
            ->assertOk()
            ->assertJsonPath('trail_slug', 'gede-via-cibodas')
            ->assertJsonPath('adm4_code', '32.03.28.2003')
            ->assertJsonPath('source', 'BMKG')
            ->assertJsonPath('available', true)
            ->assertJsonPath('forecast.0.description', 'Berawan Tebal')
            ->assertJsonPath('forecast.0.temperature_c', 17)
            ->assertJsonPath('forecast.1.description', 'Hujan Ringan');
    }

    public function test_bmkg_failure_never_invents_weather_data(): void
    {
        $gunung = Mountain::factory()->create(['province' => 'Jawa Tengah']);
        $trail = Trail::factory()->published()->for($gunung)->create([
            'slug' => 'prau-via-wates',
            'weather_adm4_code' => '33.07.13.2001',
            'weather_reference_area' => 'Campursari, Kejajar',
        ]);

        Http::fake([
            'https://api.bmkg.go.id/publik/prakiraan-cuaca*' => Http::response([], 503),
        ]);

        $this->assertSame(0, app(WeatherService::class)->refreshForTrail($trail));

        $this->getJson('/api/v1/mobile/weather/prau-via-wates')
            ->assertOk()
            ->assertJsonPath('available', false)
            ->assertJsonCount(0, 'forecast');
    }
}

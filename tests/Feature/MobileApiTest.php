<?php

namespace Tests\Feature;

use App\Enums\CompletionState;
use App\Enums\PreparationCategory;
use App\Enums\PreparationStatus;
use App\Models\Checkpoint;
use App\Models\HikingHistory;
use App\Models\Mountain;
use App\Models\Trail;
use App\Models\TripPreparationItem;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class MobileApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_mobile_api_requests_return_401(): void
    {
        $this->getJson('/api/v1/mobile/me')->assertUnauthorized();
        $this->getJson('/api/v1/mobile/dashboard')->assertUnauthorized();
        $this->getJson('/api/v1/mobile/trails')->assertUnauthorized();
    }

    public function test_mobile_login_issues_stateless_bearer_token_and_can_sync_and_logout(): void
    {
        $user = User::factory()->create([
            'email' => 'pendaki.mobile@example.test',
            'password' => Hash::make('SandiKuat123!'),
        ]);

        $this->postJson('/api/v1/mobile/auth/login', [
            'email' => $user->email,
            'password' => 'salah-sandi',
        ])->assertStatus(422);

        $login = $this->postJson('/api/v1/mobile/auth/login', [
            'email' => 'Pendaki.Mobile@Example.Test',
            'password' => 'SandiKuat123!',
            'device_name' => 'Pixel 9 Pro',
            'platform' => 'android',
        ]);

        $login->assertOk()
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('user.email', $user->email)
            ->assertJsonPath('device.device_name', 'Pixel 9 Pro')
            ->assertJsonPath('device.platform', 'android');

        $token = (string) $login->json('token');
        $this->assertStringStartsWith('mm_', $token);

        $this->withToken($token)
            ->getJson('/api/v1/mobile/me')
            ->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonCount(1, 'devices');

        $this->withToken($token)
            ->postJson('/api/v1/mobile/devices/sync', [
                'device_name' => 'Pixel 9 Pro',
                'platform' => 'android',
                'offline_packs' => ['gede-via-cibodas'],
            ])
            ->assertOk()
            ->assertJsonPath('device.offline_packs.0', 'gede-via-cibodas');

        $this->withToken($token)
            ->postJson('/api/v1/mobile/auth/logout')
            ->assertOk()
            ->assertJsonPath('status', 'logged_out');

        $this->withToken($token)
            ->getJson('/api/v1/mobile/me')
            ->assertUnauthorized();
    }

    public function test_mobile_register_creates_hiker_account_normalizes_email_and_issues_bearer_token(): void
    {
        $register = $this->postJson('/api/v1/mobile/auth/register', [
            'name' => '  Rina Pendaki  ',
            'email' => '  Rina.Baru@Contoh.ID  ',
            'password' => 'SandiBaru123',
            'password_confirmation' => 'SandiBaru123',
            'role' => 'admin',
            'device_name' => 'Memount Mobile · PWA',
            'platform' => 'pwa',
        ]);

        $register->assertCreated()
            ->assertJsonPath('token_type', 'Bearer')
            ->assertJsonPath('is_new_user', true)
            ->assertJsonPath('user.name', 'Rina Pendaki')
            ->assertJsonPath('user.email', 'rina.baru@contoh.id')
            ->assertJsonPath('device.platform', 'pwa');

        $token = (string) $register->json('token');
        $this->assertStringStartsWith('mm_', $token);

        $created = User::query()->where('email', 'rina.baru@contoh.id')->firstOrFail();
        $this->assertFalse($created->isAdmin());

        $this->withToken($token)
            ->getJson('/api/v1/mobile/me')
            ->assertOk()
            ->assertJsonPath('user.email', 'rina.baru@contoh.id');

        // Email sama dengan huruf besar berbeda tetap ditolak.
        $this->postJson('/api/v1/mobile/auth/register', [
            'name' => 'Duplikat',
            'email' => 'RINA.BARU@CONTOH.ID',
            'password' => 'SandiBaru123',
            'password_confirmation' => 'SandiBaru123',
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_full_mobile_hike_lifecycle_syncs_directly_to_web_history(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('SandiKuat123!'),
        ]);
        $otherUser = User::factory()->create();

        $gunung = Mountain::factory()->create([
            'name' => 'Gunung Gede',
            'slug' => 'gede',
            'province' => 'Jawa Barat',
            'elevation_mdpl' => 2958,
        ]);
        $trail = Trail::factory()->published()->for($gunung)->create([
            'name' => 'Gede via Cibodas',
            'slug' => 'gede-via-cibodas',
            'distance_km' => 11.4,
            'elevation_gain_m' => 1650,
            'estimated_duration_minutes' => 420,
            'camping_available' => true,
            'weather_adm4_code' => '32.03.28.2003',
            'weather_reference_area' => 'Ciloto, Cipanas',
        ]);
        Checkpoint::factory()->for($trail)->create(['sequence' => 1, 'name' => 'Basecamp Cibodas', 'elevation_m' => 1360]);
        Checkpoint::factory()->for($trail)->create(['sequence' => 2, 'name' => 'Kandang Badak', 'elevation_m' => 2395]);
        Checkpoint::factory()->for($trail)->create(['sequence' => 3, 'name' => 'Puncak Gede', 'elevation_m' => 2958]);

        $token = (string) $this->postJson('/api/v1/mobile/auth/login', [
            'email' => $user->email,
            'password' => 'SandiKuat123!',
            'device_name' => 'iPhone 16',
            'platform' => 'ios',
        ])->json('token');

        $otherToken = (string) $this->postJson('/api/v1/mobile/auth/login', [
            'email' => $otherUser->email,
            'password' => 'password',
        ])->json('token');

        // 1. Browse trails and verify verified geometry + map tiles + detail contract for Expo & Mobile PWA
        $this->withToken($token)
            ->getJson('/api/v1/mobile/trails')
            ->assertOk()
            ->assertJsonPath('data.0.slug', 'gede-via-cibodas')
            ->assertJsonPath('data.0.geometry.type', 'LineString')
            ->assertJsonStructure(['map_tiles' => ['satellite', 'topography']]);

        $this->withToken($token)
            ->getJson('/api/v1/mobile/trails/gede-via-cibodas')
            ->assertOk()
            ->assertJsonPath('trail.slug', 'gede-via-cibodas')
            ->assertJsonPath('map.geometry.type', 'LineString')
            ->assertJsonStructure(['official_status' => ['statusLabel']])
            ->assertJsonPath('checkpoints.0.nama', 'Basecamp Cibodas')
            ->assertJsonPath('checkpoints.0.elevasi', '1.360 m');

        // 2. Create trip plan
        $tripRes = $this->withToken($token)
            ->postJson('/api/v1/mobile/trips', [
                'trail_slug' => 'gede-via-cibodas',
                'trip_type' => 'CAMPING',
                'participants_count' => 2,
            ])
            ->assertCreated();

        $tripId = (int) $tripRes->json('trip.id');
        $item = TripPreparationItem::create([
            'trip_plan_id' => $tripId,
            'category' => PreparationCategory::EQUIPMENT->value,
            'label' => 'Headlamp dan baterai cadangan',
            'is_critical' => true,
            'status' => PreparationStatus::NOT_CONFIRMED->value,
        ]);
        $firstItemId = $item->id;

        // Another user must be forbidden from reading or mutating this trip (IDOR guard)
        $this->withToken($otherToken)
            ->postJson("/api/v1/mobile/trips/{$tripId}/start")
            ->assertForbidden();
        $this->withToken($otherToken)
            ->getJson("/api/v1/mobile/trips/{$tripId}/offline-pack")
            ->assertForbidden();
        $this->withToken($otherToken)
            ->postJson("/api/v1/mobile/trips/{$tripId}/preparation/{$firstItemId}/toggle")
            ->assertForbidden();
        $this->withToken($otherToken)
            ->postJson("/api/v1/mobile/trips/{$tripId}/track", [
                'points' => [['latitude' => -6.7434, 'longitude' => 107.0052]],
            ])
            ->assertForbidden();
        $this->withToken($otherToken)
            ->postJson("/api/v1/mobile/trips/{$tripId}/finish")
            ->assertForbidden();

        // 3. Toggle checklist item
        $this->withToken($token)
            ->postJson("/api/v1/mobile/trips/{$tripId}/preparation/{$firstItemId}/toggle")
            ->assertOk()
            ->assertJsonPath('item.status', PreparationStatus::CONFIRMED->value);

        // 4. Download offline pack (also registers pack in device sync)
        $this->withToken($token)
            ->getJson("/api/v1/mobile/trips/{$tripId}/offline-pack")
            ->assertOk()
            ->assertJsonPath('trail.slug', 'gede-via-cibodas')
            ->assertJsonPath('emergency.national_emergency', '112')
            ->assertJsonPath('emergency.basarnas', '115');

        // 5. Start live GPS session, upload track points, arrive checkpoint, pause/resume
        $this->withToken($token)
            ->postJson("/api/v1/mobile/trips/{$tripId}/start")
            ->assertOk()
            ->assertJsonPath('status', 'started');

        $this->withToken($token)
            ->postJson("/api/v1/mobile/trips/{$tripId}/track", [
                'points' => [
                    ['latitude' => -6.7434, 'longitude' => 107.0052, 'elevation_m' => 1360],
                    ['latitude' => -6.7615, 'longitude' => 106.9938, 'elevation_m' => 2395],
                    ['latitude' => -6.78833, 'longitude' => 106.98167, 'elevation_m' => 2958],
                ],
            ])
            ->assertOk()
            ->assertJsonPath('stored_points', 3)
            ->assertJsonPath('total_points', 3);

        $this->withToken($token)
            ->postJson("/api/v1/mobile/trips/{$tripId}/checkpoints/arrive", ['sequence' => 2])
            ->assertOk()
            ->assertJsonPath('reached_checkpoint_sequence', 2);

        $this->withToken($token)
            ->postJson("/api/v1/mobile/trips/{$tripId}/pause")
            ->assertOk();

        $this->withToken($token)
            ->postJson("/api/v1/mobile/trips/{$tripId}/resume")
            ->assertOk();

        // 6. Finish hike and verify immediate sync into HikingHistory + Web Desktop
        $this->withToken($token)
            ->postJson("/api/v1/mobile/trips/{$tripId}/finish", [
                'completion_state' => 'COMPLETED',
                'distance_m' => 11200,
                'gain_m' => 1620,
                'moving_minutes' => 390,
            ])
            ->assertOk()
            ->assertJsonPath('status', 'completed')
            ->assertJsonPath('synced_to_web', true);

        $history = HikingHistory::query()->where('user_id', $user->id)->where('trip_plan_id', $tripId)->first();
        $this->assertNotNull($history);
        $this->assertSame(CompletionState::COMPLETED, $history->completion_state);
        $this->assertSame(11200, $history->recorded_distance_m);
        $this->assertSame(1620, $history->recorded_gain_m);
    }
}

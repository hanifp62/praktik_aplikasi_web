<?php

namespace Tests\Feature;

use App\Models\MobileApiToken;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class MobilePwaAppTest extends TestCase
{
    use RefreshDatabase;

    public function test_mobile_pwa_manifest_returns_dedicated_mobile_scope(): void
    {
        $this->get('/mobile/manifest.webmanifest')
            ->assertOk()
            ->assertHeader('Content-Type', 'application/manifest+json')
            ->assertJsonPath('start_url', '/mobile')
            ->assertJsonPath('scope', '/mobile')
            ->assertJsonPath('display', 'standalone');
    }

    public function test_guest_can_open_mobile_pwa_routes_for_native_login(): void
    {
        $this->get('/mobile')
            ->assertOk()
            ->assertSee('href="/mobile/manifest.webmanifest"', false)
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Mobile/App')
                ->where('tabAwal', 'beranda')
                ->where('mobileToken', null));

        $this->get('/login')
            ->assertOk()
            ->assertSee('href="/manifest.webmanifest"', false);

        $this->get('/mobile/darurat')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Mobile/App')
                ->where('tabAwal', 'darurat'));
    }

    public function test_authenticated_web_user_receives_automatic_bearer_handoff_in_mobile_pwa(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get('/mobile/mendaki')
            ->assertOk()
            ->assertInertia(fn (AssertableInertia $page) => $page
                ->component('Mobile/App')
                ->where('tabAwal', 'mendaki')
                ->where('mobileToken', fn (?string $token) => is_string($token) && str_starts_with($token, 'mm_')));

        $this->assertSame(1, MobileApiToken::query()->where('user_id', $user->id)->where('platform', 'pwa')->count());
    }
}

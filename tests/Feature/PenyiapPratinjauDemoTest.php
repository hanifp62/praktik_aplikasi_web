<?php

namespace Tests\Feature;

use App\Support\PenyiapPratinjauDemo;
use Tests\TestCase;

/**
 * Menjaga 6 pagar keselamatan PenyiapPratinjauDemo agar tidak pernah menyentuh
 * basis data produksi, PostgreSQL, atau SQLite di luar /tmp/.
 */
class PenyiapPratinjauDemoTest extends TestCase
{
    public function test_refuses_when_database_is_in_memory_or_non_sqlite_or_demo_off(): void
    {
        config([
            'app.demo' => true,
            'database.default' => 'sqlite',
            'database.connections.sqlite.database' => ':memory:',
        ]);
        $this->assertFalse(PenyiapPratinjauDemo::layakDisiapkan());

        config([
            'app.demo' => false,
            'database.default' => 'sqlite',
            'database.connections.sqlite.database' => '/tmp/memount-preview-test.sqlite',
        ]);
        $this->assertFalse(PenyiapPratinjauDemo::layakDisiapkan());

        config([
            'app.demo' => true,
            'database.default' => 'pgsql',
            'database.connections.sqlite.database' => '/tmp/memount-preview-test.sqlite',
        ]);
        $this->assertFalse(PenyiapPratinjauDemo::layakDisiapkan());

        config([
            'app.demo' => true,
            'database.default' => 'sqlite',
            'database.connections.sqlite.database' => '/tmp/../database/demo.sqlite',
        ]);
        $this->assertFalse(PenyiapPratinjauDemo::layakDisiapkan());
    }

    public function test_allows_only_explicit_tmp_sqlite_when_demo_is_active_outside_production(): void
    {
        config([
            'app.demo' => true,
            'database.default' => 'sqlite',
            'database.connections.sqlite.driver' => 'sqlite',
            'database.connections.sqlite.database' => '/tmp/memount-preview-check.sqlite',
        ]);

        $this->assertTrue(PenyiapPratinjauDemo::layakDisiapkan());
    }

    public function test_allows_preview_container_when_forced_production_env_carries_preview_marker(): void
    {
        $this->app->detectEnvironment(fn () => 'production');
        config([
            'app.demo' => true,
            'app.vercel_env' => 'production',
            'app.preview_demo' => false,
            'database.default' => 'sqlite',
            'database.connections.sqlite.driver' => 'sqlite',
            'database.connections.sqlite.database' => '/tmp/memount-preview-check.sqlite',
        ]);

        $this->assertFalse(PenyiapPratinjauDemo::layakDisiapkan());
        $this->assertFalse(PenyiapPratinjauDemo::bolehMasukContoh());

        config(['app.vercel_env' => 'preview']);

        $this->assertTrue(PenyiapPratinjauDemo::layakDisiapkan());
        $this->assertTrue(PenyiapPratinjauDemo::bolehMasukContoh());
    }

    public function test_preview_demo_login_returns_404_when_demo_is_inactive(): void
    {
        config(['app.demo' => false, 'database.default' => 'sqlite']);

        $this->post(route('preview.demo-login'))->assertNotFound();
    }
}

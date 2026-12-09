<?php

namespace App\Support;

use Database\Seeders\DemoSeeder;
use Illuminate\Database\Migrations\Migrator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Penyiap basis data SQLite efemeral khusus deployment pratinjau (Vercel Preview).
 *
 * Enam pagar aktif sekaligus sebelum apa pun disentuh:
 * 1. Bukan lingkungan production;
 * 2. APP_DEMO aktif secara eksplisit;
 * 3. Koneksi default adalah sqlite;
 * 4. Pengemudi koneksi sqlite benar-benar sqlite;
 * 5. Berkas berada di dalam /tmp/, berakhiran .sqlite, tanpa traversal "..", bukan symlink;
 * 6. Tabel trails belum ada (idempoten, hanya jalan sekali saat cold start wadah).
 *
 * Dengan enam pagar ini, basis data produksi PostgreSQL/Supabase maupun SQLite pengujian
 * (:memory:) tidak pernah tersentuh.
 */
final class PenyiapPratinjauDemo
{
    public const KUNCI = '/tmp/memount-preview.lock';

    private static bool $sudahDiperiksa = false;

    public static function adalahLingkunganPratinjau(): bool
    {
        if (! app()->environment('production')) {
            return true;
        }

        return config('app.vercel_env') === 'preview' || (bool) config('app.preview_demo');
    }

    public static function layakDisiapkan(): bool
    {
        if (! self::adalahLingkunganPratinjau()) {
            return false;
        }

        if (! (bool) config('app.demo')) {
            return false;
        }

        if (config('database.default') !== 'sqlite') {
            return false;
        }

        if (config('database.connections.sqlite.driver') !== 'sqlite') {
            return false;
        }

        $berkas = (string) config('database.connections.sqlite.database');

        if ($berkas === '' || $berkas === ':memory:' || str_contains($berkas, '..')) {
            return false;
        }

        if (! str_starts_with($berkas, '/tmp/') || ! str_ends_with($berkas, '.sqlite')) {
            return false;
        }

        if (file_exists($berkas) && is_link($berkas)) {
            return false;
        }

        return true;
    }

    /**
     * Apakah tombol masuk sekali-klik akun pratinjau (Budi Setiawan) boleh diaktifkan.
     * Hanya aktif di luar produksi saat menyajikan data contoh SQLite.
     */
    public static function bolehMasukContoh(): bool
    {
        if (! self::adalahLingkunganPratinjau()) {
            return false;
        }

        if (! PenjagaDataContoh::sedangDisajikan()) {
            return false;
        }

        $koneksi = (string) config('database.default');
        $pengemudi = (string) config("database.connections.{$koneksi}.driver");

        return $pengemudi === 'sqlite';
    }

    public function siapkanBilaPerlu(): void
    {
        if (self::$sudahDiperiksa || ! self::layakDisiapkan()) {
            return;
        }

        self::$sudahDiperiksa = true;

        $berkas = (string) config('database.connections.sqlite.database');
        $kunci = @fopen(self::KUNCI, 'c+');

        if ($kunci !== false) {
            flock($kunci, LOCK_EX);
        }

        try {
            if (! file_exists($berkas)) {
                @touch($berkas);
            }

            if (Schema::hasTable('trails')) {
                return;
            }

            $sesiLama = config('session.driver');
            app(PenjagaDataContoh::class)->putuskanSaluranLuar();
            config(['session.driver' => $sesiLama]);

            /** @var Migrator $migrator */
            $migrator = app('migrator');
            $migrator->setConnection('sqlite');

            if (! $migrator->repositoryExists()) {
                $migrator->getRepository()->createRepository();
            }

            $migrator->run([database_path('migrations')]);

            DB::connection('sqlite')->statement('PRAGMA foreign_keys = ON');

            app()->make(DemoSeeder::class)->run();
        } finally {
            if ($kunci !== false) {
                flock($kunci, LOCK_UN);
                fclose($kunci);
            }
        }
    }

    public static function resetPenandaUntukPengujian(): void
    {
        self::$sudahDiperiksa = false;
    }
}

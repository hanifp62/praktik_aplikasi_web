<?php

namespace Tests\Spatial;

use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;

/**
 * Paritas PostgreSQL (R-024) untuk kolom identitas Google OAuth di tabel `users`:
 * beberapa pengguna tanpa `google_id` (NULL) boleh hidup berdampingan, tetapi dua pengguna tidak
 * boleh memiliki `google_id` yang sama, dan RLS pada `users` tetap aktif.
 */
class UserGoogleAuthSchemaTest extends SpatialTestCase
{
    public function test_users_allows_multiple_null_google_ids_and_enforces_unique_non_null_google_id(): void
    {
        $a = User::factory()->create(['email' => 'tanpa-google-1@contoh.id']);
        $b = User::factory()->create(['email' => 'tanpa-google-2@contoh.id']);
        $this->assertNull($a->google_id);
        $this->assertNull($b->google_id);

        $a->forceFill(['google_id' => 'sub-unik-pg-1', 'google_avatar_url' => 'https://lh3.googleusercontent.com/a/1'])->save();

        $this->expectException(QueryException::class);
        $b->forceFill(['google_id' => 'sub-unik-pg-1'])->save();
    }

    public function test_users_table_keeps_row_level_security_enabled(): void
    {
        $row = DB::selectOne("SELECT rowsecurity FROM pg_tables WHERE schemaname = 'public' AND tablename = 'users'");

        $this->assertNotNull($row);
        $this->assertTrue((bool) $row->rowsecurity);
    }
}

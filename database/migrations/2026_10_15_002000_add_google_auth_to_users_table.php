<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Identitas Google OAuth 2.0 / OIDC pada akun pengguna (Web + Mobile PWA + Expo Native).
 *
 * Aditif dan boleh kosong: akun lama berbasis email/sandi tetap utuh tanpa perubahan, dan
 * kolom `google_id` bersifat unik agar satu akun Google hanya terikat pada satu akun Memount.
 * Tabel `users` sudah dilindungi RLS dan pencabutan hak PostgREST (2026_09_20_000100 &
 * 2026_10_12_020612).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('google_id', 64)->nullable()->unique()->after('email');
            $table->string('google_avatar_url', 500)->nullable()->after('google_id');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->dropUnique(['google_id']);
            $table->dropColumn(['google_id', 'google_avatar_url']);
        });
    }
};

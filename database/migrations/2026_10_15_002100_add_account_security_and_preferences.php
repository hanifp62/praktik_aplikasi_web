<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('phone', 24)->nullable()->after('email');
            $table->timestamp('phone_verified_at')->nullable()->after('phone');
            $table->boolean('has_manual_password')->default(true)->after('password');
            $table->timestamp('mfa_enabled_at')->nullable()->after('google_avatar_url');
            $table->string('mfa_method', 16)->nullable()->after('mfa_enabled_at');
            $table->text('mfa_secret')->nullable()->after('mfa_method');
            $table->text('mfa_recovery_codes')->nullable()->after('mfa_secret');
        });

        Schema::table('user_preferences', function (Blueprint $table): void {
            $table->foreignId('target_mountain_id')
                ->nullable()
                ->after('region_preference')
                ->constrained('mountains')
                ->nullOnDelete();
            $table->index('target_mountain_id', 'user_preferences_target_mountain_id_idx');
        });

        Schema::create('account_security_codes', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('purpose', 32);
            $table->string('code_hash', 64);
            $table->string('target_value', 255)->nullable();
            $table->unsignedSmallInteger('attempts')->default(0);
            $table->timestamp('expires_at');
            $table->timestamp('consumed_at')->nullable();
            $table->timestamp('created_at')->nullable();

            $table->index(['user_id', 'purpose', 'consumed_at'], 'account_security_codes_lookup_idx');
        });

        if (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE account_security_codes ENABLE ROW LEVEL SECURITY');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('account_security_codes');

        Schema::table('user_preferences', function (Blueprint $table): void {
            $table->dropConstrainedForeignId('target_mountain_id');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn([
                'phone',
                'phone_verified_at',
                'has_manual_password',
                'mfa_enabled_at',
                'mfa_method',
                'mfa_secret',
                'mfa_recovery_codes',
            ]);
        });
    }
};

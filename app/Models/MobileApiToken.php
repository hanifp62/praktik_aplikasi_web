<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

/**
 * Token autentikasi pendamping Mobile (PWA & Expo React Native) tanpa ketergantungan
 * paket tambahan. Token mentah hanya dikembalikan sekali saat penerbitan; basis data
 * hanya menyimpan hash SHA-256 dan metadata perangkat tersinkron untuk layar Profil.
 */
#[Fillable([
    'user_id', 'device_name', 'platform', 'token_hash', 'offline_packs',
    'last_used_at', 'last_sync_at', 'expires_at', 'revoked_at',
])]
#[Hidden(['token_hash'])]
class MobileApiToken extends Model
{
    protected function casts(): array
    {
        return [
            'offline_packs' => 'array',
            'last_used_at' => 'datetime',
            'last_sync_at' => 'datetime',
            'expires_at' => 'datetime',
            'revoked_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->whereNull('revoked_at')
            ->where(function (Builder $q): void {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
            });
    }

    /**
     * @return array{token: self, plainText: string}
     */
    public static function issueFor(User $user, string $deviceName, string $platform = 'pwa'): array
    {
        $plainText = 'mm_'.Str::random(48);

        $token = self::create([
            'user_id' => $user->id,
            'device_name' => Str::limit(trim($deviceName) ?: 'Perangkat Mobile', 120, ''),
            'platform' => in_array($platform, ['android', 'ios', 'pwa'], true) ? $platform : 'pwa',
            'token_hash' => hash('sha256', $plainText),
            'last_used_at' => now(),
            'last_sync_at' => now(),
            'expires_at' => now()->addDays(90),
        ]);

        return ['token' => $token, 'plainText' => $plainText];
    }

    public static function findValid(string $plainText): ?self
    {
        if (! str_starts_with($plainText, 'mm_') || strlen($plainText) < 20) {
            return null;
        }

        return self::query()
            ->active()
            ->where('token_hash', hash('sha256', $plainText))
            ->with('user')
            ->first();
    }

    public function revoke(): void
    {
        if ($this->revoked_at === null) {
            $this->forceFill(['revoked_at' => now()])->save();
        }
    }
}

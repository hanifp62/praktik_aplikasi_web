<?php

namespace App\Models;

use App\Enums\PreferredChallenge;
use App\Enums\PreferredDuration;
use App\Enums\TripType;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'user_id', 'preferred_duration', 'preferred_trip_type', 'preferred_challenge',
    'max_elevation_gain_preference_m', 'region_preference', 'target_mountain_id',
    'record_track', 'interest_regions',
])]
class UserPreference extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'preferred_duration' => PreferredDuration::class,
            'preferred_trip_type' => TripType::class,
            'preferred_challenge' => PreferredChallenge::class,
            'record_track' => 'boolean',
            // Wilayah minat DK-42: larik kode App\Enums\InterestRegion, dibaca lewat InterestRegion::dari().
            'interest_regions' => 'array',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function targetMountain(): BelongsTo
    {
        return $this->belongsTo(Mountain::class, 'target_mountain_id');
    }
}

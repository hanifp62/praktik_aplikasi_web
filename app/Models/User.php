<?php

namespace App\Models;

use App\Enums\UserRole;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'remember_token', 'google_id', 'mfa_secret', 'mfa_recovery_codes'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable;

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'role' => 'hiker',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'phone_verified_at' => 'datetime',
            'has_manual_password' => 'boolean',
            'mfa_enabled_at' => 'datetime',
            'mfa_secret' => 'encrypted',
            'mfa_recovery_codes' => 'encrypted:array',
            'password' => 'hashed',
            'role' => UserRole::class,
        ];
    }

    public function expertCredentials(): HasMany
    {
        return $this->hasMany(ExpertCredential::class);
    }

    /**
     * Kredensial yang benar-benar memberi hak menyumbang data jalur untuk satu gunung.
     *
     * Mengembalikan kredensialnya, bukan sekadar benar atau salah, supaya pemanggil dapat
     * mencatat sertifikat mana yang dipakai. Siapa menyumbang atas dasar apa adalah fakta
     * yang harus tersimpan, bukan disimpulkan belakangan.
     */
    public function usableTrailCredentialFor(int $mountainId): ?ExpertCredential
    {
        return $this->expertCredentials()
            ->usable()
            ->with('mountains')
            ->get()
            ->first(fn (ExpertCredential $k) => $k->mayContributeTrailData() && $k->coversMountain($mountainId));
    }

    public function profile(): HasOne
    {
        return $this->hasOne(Profile::class);
    }

    public function experience(): HasOne
    {
        return $this->hasOne(UserExperience::class);
    }

    public function preference(): HasOne
    {
        return $this->hasOne(UserPreference::class);
    }

    public function hikingGoals(): HasMany
    {
        return $this->hasMany(HikingGoal::class);
    }

    public function tripPlans(): HasMany
    {
        return $this->hasMany(TripPlan::class);
    }

    public function conditionReports(): HasMany
    {
        return $this->hasMany(TrailConditionReport::class);
    }

    public function hikingHistory(): HasMany
    {
        return $this->hasMany(HikingHistory::class);
    }

    public function personalTargets(): HasMany
    {
        return $this->hasMany(PersonalTarget::class);
    }

    public function ownedItems(): HasMany
    {
        return $this->hasMany(UserOwnedItem::class);
    }

    public function authorityMemberships(): HasMany
    {
        return $this->hasMany(AuthorityMember::class);
    }

    public function mobileApiTokens(): HasMany
    {
        return $this->hasMany(MobileApiToken::class);
    }

    public function securityCodes(): HasMany
    {
        return $this->hasMany(AccountSecurityCode::class);
    }

    public function hasMfaEnabled(): bool
    {
        return $this->mfa_enabled_at !== null && in_array($this->mfa_method, ['totp', 'email'], true);
    }

    /**
     * Berperan kurator (ruling W8-R7). Meja kurator menuntut juga keanggotaan aktif di badan yang
     * berwenang menyatakan status (OfficialStatusPolicy::viewDesk()), jadi ini saja tidak membuka
     * apa pun.
     */
    public function isCurator(): bool
    {
        return $this->role === UserRole::CURATOR;
    }

    public function isAdmin(): bool
    {
        return $this->role === UserRole::ADMIN;
    }

    public function isModerator(): bool
    {
        return in_array($this->role, [UserRole::MODERATOR, UserRole::ADMIN], true);
    }

    /**
     * PRD FR-02: recommendations require a minimum profile before they mean anything.
     */
    public function hasCompletedProfile(): bool
    {
        return $this->profile?->completed_at !== null;
    }
}

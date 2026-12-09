<?php

namespace App\Http\Requests\Profile;

use App\Enums\InterestRegion;
use App\Enums\PreferredDuration;
use App\Enums\TripType;
use App\Models\Mountain;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateHikingPreferencesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'region_preference' => ['nullable', 'string', 'max:100'],
            'interest_regions' => ['nullable', 'array'],
            'interest_regions.*' => ['string', 'distinct', Rule::enum(InterestRegion::class)],
            'preferred_trip_type' => ['required', Rule::enum(TripType::class)],
            'preferred_duration' => ['nullable', Rule::enum(PreferredDuration::class)],
            'target_mountain_id' => [
                'nullable',
                'integer',
                Rule::exists(Mountain::class, 'id')->whereNull('archived_at'),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'interest_regions.*.Illuminate\Validation\Rules\Enum' => 'Pilih wilayah minat dari daftar yang tersedia.',
            'target_mountain_id.exists' => 'Pilih gunung tujuan dari daftar gunung yang tersedia.',
        ];
    }

    /**
     * @return list<string>|null
     */
    public function wilayah(): ?array
    {
        $urut = array_map(
            fn (InterestRegion $w) => $w->value,
            InterestRegion::dari($this->validated('interest_regions')),
        );

        return $urut === [] ? null : $urut;
    }
}

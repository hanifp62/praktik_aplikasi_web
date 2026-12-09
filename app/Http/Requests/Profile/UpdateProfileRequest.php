<?php

namespace App\Http\Requests\Profile;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Nama dan email akun. Mengubah email menuntut verifikasi bertingkat (kata sandi saat ini
 * atau kode OTP email 6 digit) agar sesi yang tertinggal tidak dapat membajak akun.
 */
class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge([
                'email' => mb_strtolower(trim($this->input('email'))),
            ]);
        }
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', Rule::unique(User::class)->ignore($this->user()->id)],
            'verification_mode' => ['nullable', 'string', Rule::in(['password', 'otp'])],
            'current_password' => ['nullable', 'string'],
            'otp_code' => ['nullable', 'string', 'max:12'],
        ];
    }
}

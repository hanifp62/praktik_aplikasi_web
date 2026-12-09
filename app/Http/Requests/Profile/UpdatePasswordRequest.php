<?php

namespace App\Http\Requests\Profile;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UpdatePasswordRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function verificationMode(): string
    {
        return $this->input('verification_mode') === 'otp' ? 'otp' : 'password';
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $pakaiOtp = $this->verificationMode() === 'otp';

        return [
            'verification_mode' => ['nullable', 'string', Rule::in(['password', 'otp'])],
            'current_password' => $pakaiOtp ? ['nullable', 'string'] : ['required', 'string', 'current_password'],
            'otp_code' => $pakaiOtp ? ['required', 'string', 'regex:/^\s*\d{6}\s*$/'] : ['nullable', 'string'],
            'password' => ['required', 'string', Password::defaults(), 'confirmed'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'otp_code.required' => 'Masukkan kode OTP 6 digit yang dikirim ke email akun Anda.',
            'otp_code.regex' => 'Kode OTP harus terdiri dari 6 angka.',
        ];
    }
}

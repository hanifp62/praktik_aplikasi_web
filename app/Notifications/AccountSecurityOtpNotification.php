<?php

namespace App\Notifications;

use App\Services\Auth\AccountSecurityService;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class AccountSecurityOtpNotification extends Notification
{
    use Queueable;

    public function __construct(
        public readonly string $code,
        public readonly string $purpose,
        public readonly int $expiresInMinutes = 10,
    ) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $tujuan = match ($this->purpose) {
            AccountSecurityService::PURPOSE_PASSWORD_OTP => 'mengatur atau mengganti kata sandi akun Memount Anda',
            AccountSecurityService::PURPOSE_EMAIL_CHANGE_OTP => 'mengonfirmasi perubahan alamat email akun Memount Anda',
            AccountSecurityService::PURPOSE_PHONE_CHANGE_OTP => 'mengonfirmasi pembaruan nomor HP akun Memount Anda',
            AccountSecurityService::PURPOSE_MFA_SETUP_OTP => 'mengaktifkan Verifikasi 2 Langkah (MFA) pada akun Memount Anda',
            AccountSecurityService::PURPOSE_MFA_DISABLE_OTP => 'menonaktifkan Verifikasi 2 Langkah (MFA) pada akun Memount Anda',
            AccountSecurityService::PURPOSE_MFA_LOGIN_OTP => 'menyelesaikan proses masuk ke akun Memount Anda',
            default => 'memverifikasi tindakan keamanan pada akun Memount Anda',
        };

        return (new MailMessage)
            ->subject('Kode Verifikasi Keamanan Memount: '.$this->code)
            ->greeting('Halo,')
            ->line('Gunakan kode verifikasi 6 digit berikut untuk '.$tujuan.':')
            ->line('Kode OTP Anda: '.$this->code)
            ->line('Kode ini berlaku selama '.$this->expiresInMinutes.' menit dan hanya dapat dipakai satu kali.')
            ->line('Jangan pernah membagikan kode ini kepada siapa pun, termasuk pihak yang mengaku dari Memount. Jika Anda tidak meminta kode ini, abaikan email ini dan segera ubah kata sandi Anda.');
    }
}

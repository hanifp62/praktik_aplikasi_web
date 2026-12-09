<?php

namespace App\Services\Auth;

/**
 * Implementasi murni PHP untuk TOTP RFC 6238 (SHA-1, 6 digit, interval 30 detik) dan
 * kode pemulihan sekali pakai tanpa dependensi Composer tambahan (R-020).
 */
final class TotpService
{
    private const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

    private const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    public function generateSecret(int $bytes = 20): string
    {
        return $this->base32Encode(random_bytes($bytes));
    }

    public function codeAt(string $base32Secret, int $timestamp, int $period = 30, int $digits = 6): string
    {
        $key = $this->base32Decode($base32Secret);
        $counter = intdiv($timestamp, $period);
        $binaryCounter = pack('N*', 0, $counter);
        $hash = hash_hmac('sha1', $binaryCounter, $key, true);
        $offset = ord($hash[19]) & 0x0F;
        $binary = ((ord($hash[$offset]) & 0x7F) << 24)
            | ((ord($hash[$offset + 1]) & 0xFF) << 16)
            | ((ord($hash[$offset + 2]) & 0xFF) << 8)
            | (ord($hash[$offset + 3]) & 0xFF);

        $modulo = 10 ** $digits;

        return str_pad((string) ($binary % $modulo), $digits, '0', STR_PAD_LEFT);
    }

    public function verify(string $base32Secret, string $code, int $window = 1, ?int $timestamp = null): bool
    {
        $bersih = preg_replace('/\s+/', '', trim($code)) ?? '';

        if (! preg_match('/^\d{6}$/', $bersih)) {
            return false;
        }

        $sekarang = $timestamp ?? now()->timestamp;

        for ($geser = -$window; $geser <= $window; $geser++) {
            $kandidat = $this->codeAt($base32Secret, $sekarang + ($geser * 30));

            if (hash_equals($kandidat, $bersih)) {
                return true;
            }
        }

        return false;
    }

    public function provisioningUri(string $email, string $secret, string $issuer = 'Memount'): string
    {
        $label = rawurlencode($issuer.':'.$email);

        return 'otpauth://totp/'.$label.'?'.http_build_query([
            'secret' => $secret,
            'issuer' => $issuer,
            'algorithm' => 'SHA1',
            'digits' => 6,
            'period' => 30,
        ], '', '&', PHP_QUERY_RFC3986);
    }

    /**
     * @return list<string>
     */
    public function generateRecoveryCodes(int $count = 8): array
    {
        $daftar = [];
        $panjang = strlen(self::RECOVERY_ALPHABET) - 1;

        for ($i = 0; $i < $count; $i++) {
            $bagianA = '';
            $bagianB = '';

            for ($j = 0; $j < 4; $j++) {
                $bagianA .= self::RECOVERY_ALPHABET[random_int(0, $panjang)];
                $bagianB .= self::RECOVERY_ALPHABET[random_int(0, $panjang)];
            }

            $daftar[] = $bagianA.'-'.$bagianB;
        }

        return $daftar;
    }

    public function hashRecoveryCode(string $code): string
    {
        $normal = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $code) ?? '');

        return hash_hmac('sha256', $normal, (string) config('app.key'));
    }

    private function base32Encode(string $data): string
    {
        $hasil = '';
        $buffer = 0;
        $bits = 0;

        $panjang = strlen($data);
        for ($i = 0; $i < $panjang; $i++) {
            $buffer = ($buffer << 8) | ord($data[$i]);
            $bits += 8;

            while ($bits >= 5) {
                $bits -= 5;
                $hasil .= self::ALPHABET[($buffer >> $bits) & 0x1F];
            }
        }

        if ($bits > 0) {
            $hasil .= self::ALPHABET[($buffer << (5 - $bits)) & 0x1F];
        }

        return $hasil;
    }

    private function base32Decode(string $encoded): string
    {
        $bersih = strtoupper(preg_replace('/[^A-Z2-7]/', '', $encoded) ?? '');
        $hasil = '';
        $buffer = 0;
        $bits = 0;

        $panjang = strlen($bersih);
        for ($i = 0; $i < $panjang; $i++) {
            $posisi = strpos(self::ALPHABET, $bersih[$i]);
            if ($posisi === false) {
                continue;
            }
            $buffer = ($buffer << 5) | $posisi;
            $bits += 5;

            if ($bits >= 8) {
                $bits -= 8;
                $hasil .= chr(($buffer >> $bits) & 0xFF);
            }
        }

        return $hasil;
    }
}

<?php

namespace App\Support;

use App\Enums\TechnicalDemand;
use App\Enums\TripType;
use App\Enums\WaterAvailability;
use App\Models\Trail;
use Illuminate\Database\Eloquent\Builder;

/**
 * Sumber kebenaran tunggal klasifikasi gaya pendakian (Tektok vs Camping) dan
 * ringkasan panduan pemula di seluruh aplikasi (Web publik, Web terautentikasi,
 * Mobile API, dan halaman detail).
 *
 * Aturan seragam:
 * - Tektok: durasi estimasi <= 8 jam (480 menit), atau jalur tanpa area kemah
 *   yang durasinya masih muat dalam satu hari penuh (<= 16 jam).
 * - Camping: memiliki area kemah dan durasi estimasi > 8 jam (atau belum ada
 *   estimasi durasi).
 */
final class GayaPendakianJalur
{
    public const BATAS_DURASI_TEKTOK_MENIT = 480;

    public static function apakahTektok(Trail $trail): bool
    {
        $durasi = $trail->estimated_duration_minutes;

        if ($durasi !== null && $durasi > 0) {
            if ($durasi <= self::BATAS_DURASI_TEKTOK_MENIT) {
                return true;
            }

            return ! $trail->camping_available
                && $durasi <= TripType::TEKTOK->typicalMaxDurationMinutes();
        }

        return ! $trail->camping_available;
    }

    public static function apakahCamping(Trail $trail): bool
    {
        if (! $trail->camping_available) {
            return false;
        }

        $durasi = $trail->estimated_duration_minutes;

        return $durasi === null || $durasi <= 0 || $durasi > self::BATAS_DURASI_TEKTOK_MENIT;
    }

    /**
     * Daftar nilai enum TripType yang lolos untuk saringan Jelajah.
     *
     * @return list<string>
     */
    public static function jenisUntuk(Trail $trail): array
    {
        $hasil = [];

        if (self::apakahTektok($trail)) {
            $hasil[] = TripType::TEKTOK->value;
        }

        if (self::apakahCamping($trail)) {
            $hasil[] = TripType::CAMPING->value;
        }

        return $hasil;
    }

    public static function labelUtama(Trail $trail): string
    {
        if (self::apakahTektok($trail) && ! self::apakahCamping($trail)) {
            return 'Tektok';
        }

        if (self::apakahCamping($trail)) {
            return 'Camping';
        }

        return 'Tektok';
    }

    /**
     * Terapkan saringan gaya pendakian yang sama persis pada kueri SQL.
     *
     * @param  Builder<Trail>  $kueri
     * @return Builder<Trail>
     */
    public static function terapkanPadaKueri(Builder $kueri, string $gaya): Builder
    {
        $normal = strtoupper(trim($gaya));

        if ($normal === TripType::TEKTOK->value) {
            $batas = self::BATAS_DURASI_TEKTOK_MENIT;
            $maksHari = TripType::TEKTOK->typicalMaxDurationMinutes();

            return $kueri->where(function (Builder $q) use ($batas, $maksHari): void {
                $q->where(function (Builder $sub) use ($batas): void {
                    $sub->whereNotNull('estimated_duration_minutes')
                        ->where('estimated_duration_minutes', '>', 0)
                        ->where('estimated_duration_minutes', '<=', $batas);
                })->orWhere(function (Builder $sub) use ($maksHari): void {
                    $sub->where('camping_available', false)
                        ->where(function (Builder $d) use ($maksHari): void {
                            $d->whereNull('estimated_duration_minutes')
                                ->orWhere('estimated_duration_minutes', '<=', $maksHari);
                        });
                });
            });
        }

        if ($normal === TripType::CAMPING->value) {
            $batas = self::BATAS_DURASI_TEKTOK_MENIT;

            return $kueri->where('camping_available', true)
                ->where(function (Builder $q) use ($batas): void {
                    $q->whereNull('estimated_duration_minutes')
                        ->orWhere('estimated_duration_minutes', '<=', 0)
                        ->orWhere('estimated_duration_minutes', '>', $batas);
                });
        }

        return $kueri;
    }

    /**
     * Ringkasan panduan faktual untuk pendaki pemula berdasarkan data jalur.
     * Tidak pernah menjanjikan keamanan; selalu menjelaskan karakter medan dan persiapan.
     */
    public static function panduanPemula(Trail $trail): string
    {
        $bagian = [];

        $teknis = $trail->technical_demand;
        if ($teknis === TechnicalDemand::LOW) {
            $bagian[] = 'Medan teknis rendah dan ritme naik relatif bertahap untuk latihan pemula.';
        } elseif ($teknis === TechnicalDemand::MODERATE) {
            $bagian[] = 'Medan teknis menengah; pemula sebaiknya ikut pendamping berpengalaman dan latihan fisik sebelumnya.';
        } elseif ($teknis === TechnicalDemand::HIGH || $teknis === TechnicalDemand::VERY_HIGH) {
            $bagian[] = 'Tuntutan teknis tinggi dan tanjakan panjang; disarankan bagi pendaki berpengalaman atau bersama pemandu resmi.';
        } else {
            $bagian[] = 'Periksa profil elevasi dan daftar pos sebelum menyusun jadwal keberangkatan.';
        }

        if (self::apakahCamping($trail)) {
            $bagian[] = 'Siapkan perlengkapan bermalam dan cadangan pakaian hangat.';
        } else {
            $bagian[] = 'Dapat direncanakan sebagai tektok satu hari dengan berangkat pagi dari basecamp.';
        }

        if ($trail->water_availability === WaterAvailability::SCARCE || $trail->water_availability === WaterAvailability::LIMITED) {
            $bagian[] = 'Sumber air terbatas, bawa persediaan air penuh sejak pos awal.';
        }

        return implode(' ', $bagian);
    }
}

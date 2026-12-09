<?php

namespace App\Support;

/**
 * Pemetaan foto terkurasi gunung Indonesia (lokal di public/images/gunung/*.webp)
 * untuk halaman publik dan pratinjau tanpa ketergantungan host luar (DK-37, R-017).
 *
 * Foto resmi yang diunggah admin (MountainPhoto) selalu didahulukan bila tersedia;
 * foto laporan kondisi komunitas tidak pernah dijadikan foto hero.
 */
final class MediaGunung
{
    public const PETA_SATELIT = '/images/gunung/satelit-peta.webp';

    public const HUTAN_GELAP = '/images/gunung/hutan-gelap.webp';

    public const LOGIN_HUTAN = '/images/gunung/gede-hutan.webp';

    public const KAWAH_SATELIT = '/images/gunung/kawah-satelit.webp';

    public const HERO_PRAU = '/images/gunung/prau.webp';

    /**
     * Memilih foto utama terkurasi berdasarkan slug gunung atau jalur.
     */
    public static function fotoUntuk(?string $slugAtauNama, ?string $fotoResmi = null): string
    {
        if (filled($fotoResmi)) {
            return (string) $fotoResmi;
        }

        $teks = strtolower((string) $slugAtauNama);

        return match (true) {
            str_contains($teks, 'prau'), str_contains($teks, 'merbabu'), str_contains($teks, 'lawu') => '/images/gunung/prau.webp',
            str_contains($teks, 'andong'), str_contains($teks, 'ungaran') => '/images/gunung/andong.webp',
            str_contains($teks, 'papandayan'), str_contains($teks, 'sibayak'), str_contains($teks, 'raung') => '/images/gunung/papandayan.webp',
            str_contains($teks, 'pangrango'), str_contains($teks, 'salak'), str_contains($teks, 'halau'), str_contains($teks, 'binaiya') => '/images/gunung/gede-hutan.webp',
            str_contains($teks, 'gede'), str_contains($teks, 'latimojong'), str_contains($teks, 'kerinci') => '/images/gunung/gede.webp',
            str_contains($teks, 'batur'), str_contains($teks, 'agung'), str_contains($teks, 'sumbing'), str_contains($teks, 'sindoro') => '/images/gunung/batur.webp',
            str_contains($teks, 'rinjani'), str_contains($teks, 'semeru'), str_contains($teks, 'slamet'), str_contains($teks, 'arjuno') => '/images/gunung/kawah-satelit.webp',
            default => '/images/gunung/andong.webp',
        };
    }

    /**
     * Galeri 3 foto untuk bento rincian jalur (foto utama, kawah/satelit, punggungan).
     *
     * @return array{0: string, 1: string, 2: string}
     */
    public static function galeriUntuk(?string $slugAtauNama, ?string $fotoResmi = null): array
    {
        $utama = self::fotoUntuk($slugAtauNama, $fotoResmi);
        $teks = strtolower((string) $slugAtauNama);

        $sekunderAtas = str_contains($teks, 'rinjani')
            ? '/images/gunung/batur.webp'
            : '/images/gunung/kawah-satelit.webp';

        $sekunderBawah = str_contains($teks, 'prau')
            ? '/images/gunung/andong.webp'
            : '/images/gunung/prau.webp';

        return [$utama, $sekunderAtas, $sekunderBawah];
    }
}

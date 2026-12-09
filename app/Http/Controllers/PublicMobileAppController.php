<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

/**
 * Halaman publik "Aplikasi Mobile" (Figma W1-05/06/07 dan Konten Pasang Mobile.png):
 * menjelaskan pemasangan langsung Memount sebagai PWA di Android, iOS, maupun desktop
 * untuk pelacakan GPS, peta luring, dan mode lapangan kontras tinggi.
 */
class PublicMobileAppController extends Controller
{
    public function __invoke(): Response
    {
        return Inertia::render('Public/AplikasiMobile', [
            'title' => 'Aplikasi Mobile Memount',
            'description' => 'Pasang Memount langsung ke layar utama ponsel untuk pelacakan GPS, paket jalur luring, dan tampilan mode lapangan 7:1.',
        ]);
    }
}

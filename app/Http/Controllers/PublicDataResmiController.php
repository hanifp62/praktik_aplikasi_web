<?php

namespace App\Http\Controllers;

use App\Enums\RouteFitLabel;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Halaman publik "Data resmi" (Figma W4-04): menjelaskan pemisahan tegas antara
 * penilaian Route Fit tanpa persen, data resmi balai/BMKG/PVMBG, dan laporan komunitas.
 */
class PublicDataResmiController extends Controller
{
    public function __invoke(): Response
    {
        return Inertia::render('Public/DataResmi', [
            'title' => 'Data Resmi dan Transparansi Sumber',
            'description' => 'Bagaimana Memount memisahkan data resmi balai pengelola kawasan, prakiraan cuaca BMKG, laporan gunung api PVMBG, dan laporan komunitas.',
            'kataBelumDinilai' => RouteFitLabel::UNRATED_TEXT,
        ]);
    }
}

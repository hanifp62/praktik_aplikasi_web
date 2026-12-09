<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\PenyiapPratinjauDemo;
use Database\Seeders\DemoSeeder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

/**
 * Masuk satu-klik sebagai akun pendaki contoh (Budi Setiawan) khusus pada lingkungan
 * pratinjau data contoh SQLite di luar produksi. Di produksi atau non-SQLite selalu 404.
 */
class PreviewDemoLoginController extends Controller
{
    public function __invoke(Request $request): RedirectResponse
    {
        if (! PenyiapPratinjauDemo::bolehMasukContoh()) {
            abort(404);
        }

        $pendaki = User::where('email', DemoSeeder::EMAIL_PENDAKI)->first();

        if ($pendaki === null) {
            abort(404);
        }

        Auth::login($pendaki);
        $request->session()->regenerate();

        return redirect()->route('dashboard');
    }
}

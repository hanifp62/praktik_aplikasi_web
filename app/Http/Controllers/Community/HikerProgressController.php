<?php

namespace App\Http\Controllers\Community;

use App\Http\Controllers\Controller;
use App\Models\Mountain;
use App\Models\Trail;
use App\Services\Community\HubProgres;
use App\Services\Trails\CariJalur;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Progres pendaki, dipantulkan kembali kepadanya sendiri (R-015; spec v3 bagian 6.14). Isinya
 * milik HubProgres; `?tahun=` memilih tahun yang dibuka. Hasil pencarian jalur katalog untuk
 * formulir catatan manual hanya dikirim lewat muat ulang parsial, saat pendaki mencari.
 */
class HikerProgressController extends Controller
{
    public function __invoke(Request $request, HubProgres $hub, CariJalur $cari): Response
    {
        $diminta = $request->integer('tahun');
        $kata = $request->query('cari');
        $props = $hub->untuk($request->user(), $diminta > 0 ? $diminta : null, $request->session()->get('kabar-progres'));

        // Ketinggian puncak (mdpl) hanya keterangan identitas gunung di lapisan presentasi (BR-02).
        $idGunung = collect($props['riwayat'] ?? [])->pluck('gunungId')->filter()->unique()->values()->all();
        if ($idGunung !== []) {
            $petaMdpl = Mountain::query()->whereIn('id', $idGunung)->pluck('elevation_mdpl', 'id');
            $props['riwayat'] = array_map(function (array $item) use ($petaMdpl): array {
                if (($item['mdplAngka'] ?? null) === null && isset($item['gunungId'], $petaMdpl[$item['gunungId']])) {
                    $mdpl = (int) $petaMdpl[$item['gunungId']];
                    $item['mdplAngka'] = $mdpl;
                    $item['mdpl'] = number_format($mdpl, 0, ',', '.').' mdpl';
                }

                return $item;
            }, $props['riwayat']);
        }

        return Inertia::render('Community/HikerProgress', [
            'title' => 'Progres Pendakian',
            ...$props,
            'pilihanJalur' => Inertia::optional(fn () => $cari->untuk(is_string($kata) ? $kata : '')->map(fn (Trail $t) => CariJalur::baris($t))->all()),
        ]);
    }
}

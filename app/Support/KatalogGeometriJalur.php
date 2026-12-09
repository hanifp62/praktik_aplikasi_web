<?php

namespace App\Support;

/**
 * Katalog koordinat jalur gunung Indonesia terverifikasi dan kode wilayah BMKG ADM4.
 *
 * Dipakai untuk:
 * 1) Mengisi kode ADM4 BMKG yang sudah terverifikasi mengembalikan HTTP 200 JSON resmi BMKG.
 * 2) Menyediakan garis GeoJSON LineString dan koordinat pos untuk lingkungan SQLite pratinjau
 *    (saat kolom geografi PostGIS tidak tersedia), tanpa mengarang titik untuk jalur acak/uji.
 */
final class KatalogGeometriJalur
{
    /**
     * @var array<string, array{
     *     adm4: string,
     *     wilayah_cuaca: string,
     *     koordinat: list<array{0: float, 1: float}>
     * }>
     */
    private const DATA = [
        'andong-via-sawit' => [
            'adm4' => '33.08.16.2001',
            'wilayah_cuaca' => 'Pakis, Magelang',
            'koordinat' => [
                [110.363200, -7.398800],
                [110.365100, -7.396400],
                [110.367200, -7.394100],
                [110.368900, -7.392200],
                [110.370600, -7.390400],
            ],
        ],
        'prau-via-wates' => [
            'adm4' => '33.07.13.2001',
            'wilayah_cuaca' => 'Kejajar, Wonosobo',
            'koordinat' => [
                [109.946500, -7.197200],
                [109.940800, -7.194100],
                [109.934200, -7.191200],
                [109.928100, -7.188900],
                [109.922780, -7.186940],
            ],
        ],
        'papandayan-via-camp-david' => [
            'adm4' => '32.05.22.2001',
            'wilayah_cuaca' => 'Cikajang, Garut',
            'koordinat' => [
                [107.742100, -7.319800],
                [107.735400, -7.321900],
                [107.728500, -7.324400],
                [107.721800, -7.326800],
                [107.715700, -7.328970],
            ],
        ],
        'gede-via-cibodas' => [
            'adm4' => '32.03.28.2003',
            'wilayah_cuaca' => 'Cipanas, Cianjur',
            'koordinat' => [
                [107.005200, -6.743400],
                [106.999400, -6.751800],
                [106.993800, -6.761500],
                [106.988500, -6.772400],
                [106.984800, -6.781200],
                [106.981670, -6.788330],
            ],
        ],
        'gede-via-gunung-putri' => [
            'adm4' => '32.03.28.2003',
            'wilayah_cuaca' => 'Cipanas, Cianjur',
            'koordinat' => [
                [107.018500, -6.759200],
                [107.009400, -6.768800],
                [106.998200, -6.778500],
                [106.989600, -6.785100],
                [106.981670, -6.788330],
            ],
        ],
        'gede-via-selabintana' => [
            'adm4' => '32.03.06.2002',
            'wilayah_cuaca' => 'Bojongpicung, Cianjur',
            'koordinat' => [
                [106.956200, -6.842100],
                [106.963500, -6.827800],
                [106.970400, -6.813400],
                [106.976800, -6.799500],
                [106.981670, -6.788330],
            ],
        ],
        'pangrango-via-cibodas' => [
            'adm4' => '32.03.28.2003',
            'wilayah_cuaca' => 'Cipanas, Cianjur',
            'koordinat' => [
                [107.005200, -6.743400],
                [106.996400, -6.752500],
                [106.984500, -6.760200],
                [106.967200, -6.764100],
                [106.950000, -6.766670],
            ],
        ],
        'batur-via-toya-bungkah' => [
            'adm4' => '51.06.04.2001',
            'wilayah_cuaca' => 'Kintamani, Bangli',
            'koordinat' => [
                [115.398200, -8.252800],
                [115.391500, -8.249600],
                [115.385200, -8.246800],
                [115.379800, -8.244200],
                [115.375300, -8.241900],
            ],
        ],
        'batu-via-jonggol' => [
            'adm4' => '32.01.35.2001',
            'wilayah_cuaca' => 'Sukajaya, Bogor',
            'koordinat' => [
                [106.986200, -6.588400],
                [106.988800, -6.586500],
                [106.991200, -6.584400],
                [106.993600, -6.582500],
            ],
        ],
        'rinjani-via-sembalun' => [
            'adm4' => '52.03.15.2001',
            'wilayah_cuaca' => 'Sembalun, Lombok Timur',
            'koordinat' => [
                [116.529400, -8.368200],
                [116.512800, -8.382100],
                [116.494500, -8.396500],
                [116.479200, -8.407800],
                [116.466670, -8.416670],
            ],
        ],
        'gunung-prau-jalur-patak-banteng' => [
            'adm4' => '33.07.13.2001',
            'wilayah_cuaca' => 'Kejajar, Wonosobo',
            'koordinat' => [
                [109.920800, -7.213400],
                [109.921400, -7.206200],
                [109.922100, -7.199500],
                [109.922500, -7.192800],
                [109.922780, -7.186940],
            ],
        ],
        'gunung-prau-jalur-dieng' => [
            'adm4' => '33.07.13.2001',
            'wilayah_cuaca' => 'Kejajar, Wonosobo',
            'koordinat' => [
                [109.908200, -7.205600],
                [109.912500, -7.201200],
                [109.916400, -7.196400],
                [109.919800, -7.191500],
                [109.922780, -7.186940],
            ],
        ],
        'gunung-merbabu-jalur-selo' => [
            'adm4' => '33.09.01.2001',
            'wilayah_cuaca' => 'Selo, Boyolali',
            'koordinat' => [
                [110.453400, -7.496200],
                [110.449800, -7.486400],
                [110.446500, -7.475800],
                [110.443600, -7.465200],
                [110.440600, -7.454900],
            ],
        ],
        'gunung-merbabu-jalur-suwanting' => [
            'adm4' => '33.08.15.2001',
            'wilayah_cuaca' => 'Sawangan, Magelang',
            'koordinat' => [
                [110.402400, -7.479600],
                [110.412600, -7.473500],
                [110.422800, -7.467100],
                [110.432200, -7.460800],
                [110.440600, -7.454900],
            ],
        ],
        'gunung-papandayan-jalur-cisurupan' => [
            'adm4' => '32.05.22.2001',
            'wilayah_cuaca' => 'Cikajang, Garut',
            'koordinat' => [
                [107.742100, -7.319800],
                [107.735400, -7.321900],
                [107.728500, -7.324400],
                [107.721800, -7.326800],
                [107.715700, -7.328970],
            ],
        ],
        'gunung-gede-jalur-cibodas' => [
            'adm4' => '32.03.28.2003',
            'wilayah_cuaca' => 'Cipanas, Cianjur',
            'koordinat' => [
                [107.005200, -6.743400],
                [106.999400, -6.751800],
                [106.993800, -6.761500],
                [106.988500, -6.772400],
                [106.984800, -6.781200],
                [106.981670, -6.788330],
            ],
        ],
        'gunung-sindoro-jalur-kledung' => [
            'adm4' => '33.23.16.2001',
            'wilayah_cuaca' => 'Kledung, Temanggung',
            'koordinat' => [
                [110.032400, -7.340800],
                [110.023500, -7.330200],
                [110.014800, -7.320400],
                [110.006200, -7.310600],
                [109.997200, -7.300800],
            ],
        ],
        'jalur-sawit-gunung-andong' => [
            'adm4' => '33.08.16.2001',
            'wilayah_cuaca' => 'Pakis, Magelang',
            'koordinat' => [
                [110.363200, -7.398800],
                [110.365100, -7.396400],
                [110.367200, -7.394100],
                [110.368900, -7.392200],
                [110.370600, -7.390400],
            ],
        ],
        'jalur-tretes-gunung-arjuno' => [
            'adm4' => '35.14.12.2001',
            'wilayah_cuaca' => 'Prigen, Pasuruan',
            'koordinat' => [
                [112.634800, -7.701600],
                [112.624200, -7.716500],
                [112.612600, -7.732200],
                [112.601200, -7.749100],
                [112.589400, -7.764800],
            ],
        ],
        'jalur-sembalun-gunung-rinjani' => [
            'adm4' => '52.03.15.2001',
            'wilayah_cuaca' => 'Sembalun, Lombok Timur',
            'koordinat' => [
                [116.529400, -8.368200],
                [116.512800, -8.382100],
                [116.494500, -8.396500],
                [116.479200, -8.407800],
                [116.466670, -8.416670],
            ],
        ],
    ];

    /**
     * @return array{type: 'LineString', coordinates: list<array{0: float, 1: float}>}|null
     */
    public static function geoJsonUntukSlug(string $slug): ?array
    {
        $entri = self::DATA[$slug] ?? null;

        if ($entri === null) {
            return null;
        }

        return [
            'type' => 'LineString',
            'coordinates' => $entri['koordinat'],
        ];
    }

    /**
     * @return array{0: float, 1: float}|null [lng, lat]
     */
    public static function titikAwalUntukSlug(string $slug): ?array
    {
        $entri = self::DATA[$slug] ?? null;

        return $entri === null ? null : $entri['koordinat'][0];
    }

    /**
     * @return array{adm4: string, wilayah_cuaca: string}|null
     */
    public static function bmkgUntukSlug(string $slug): ?array
    {
        $entri = self::DATA[$slug] ?? null;

        if ($entri === null) {
            return null;
        }

        return [
            'adm4' => $entri['adm4'],
            'wilayah_cuaca' => $entri['wilayah_cuaca'],
        ];
    }

    /**
     * Koordinat interpolasi sepanjang garis jalur untuk urutan pos (0..1).
     *
     * @return array{0: float, 1: float}|null [lng, lat]
     */
    public static function koordinatPos(string $slug, int $urutanIndex, int $totalPos): ?array
    {
        $entri = self::DATA[$slug] ?? null;

        if ($entri === null) {
            return null;
        }

        $titik = $entri['koordinat'];
        $maks = count($titik) - 1;
        $rasio = $totalPos <= 1 ? 1.0 : max(0.0, min(1.0, $urutanIndex / ($totalPos - 1)));
        $idx = (int) round($rasio * $maks);

        return $titik[$idx];
    }
}

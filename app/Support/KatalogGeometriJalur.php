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
        'jalur-gunung-putri-gunung-gede' => [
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
        'jalur-cibodas-gunung-pangrango' => [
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
        'jalur-cidahu-gunung-salak' => [
            'adm4' => '32.02.17.2001',
            'wilayah_cuaca' => 'Cidahu, Sukabumi',
            'koordinat' => [
                [106.716800, -6.744500],
                [106.721200, -6.737200],
                [106.725400, -6.730100],
                [106.729500, -6.723400],
                [106.733300, -6.716700],
            ],
        ],
        'jalur-cemoro-sewu-gunung-lawu' => [
            'adm4' => '33.13.06.2001',
            'wilayah_cuaca' => 'Tawangmangu, Karanganyar',
            'koordinat' => [
                [111.192800, -7.664200],
                [111.193200, -7.654800],
                [111.193600, -7.645500],
                [111.193800, -7.636200],
                [111.194200, -7.625000],
            ],
        ],
        'jalur-bambangan-gunung-slamet' => [
            'adm4' => '33.03.11.2001',
            'wilayah_cuaca' => 'Karanganyar, Purbalingga',
            'koordinat' => [
                [109.259800, -7.231200],
                [109.248500, -7.234500],
                [109.237200, -7.237600],
                [109.226800, -7.240200],
                [109.214200, -7.242200],
            ],
        ],
        'jalur-garung-gunung-sumbing' => [
            'adm4' => '33.07.12.2001',
            'wilayah_cuaca' => 'Garung, Wonosobo',
            'koordinat' => [
                [110.025800, -7.338500],
                [110.036500, -7.349200],
                [110.048200, -7.360400],
                [110.059800, -7.372100],
                [110.070600, -7.384200],
            ],
        ],
        'jalur-mawar-gunung-ungaran' => [
            'adm4' => '33.22.18.2001',
            'wilayah_cuaca' => 'Ungaran Barat, Semarang',
            'koordinat' => [
                [110.354800, -7.204200],
                [110.349200, -7.199500],
                [110.343500, -7.193800],
                [110.338200, -7.188200],
                [110.333300, -7.183300],
            ],
        ],
        'jalur-ranu-pani-gunung-semeru' => [
            'adm4' => '35.08.19.2001',
            'wilayah_cuaca' => 'Klakah, Lumajang',
            'koordinat' => [
                [112.948200, -8.014500],
                [112.936500, -8.034200],
                [112.923500, -8.050600],
                [112.921200, -8.081500],
                [112.922200, -8.108000],
            ],
        ],
        'jalur-kalibaru-gunung-raung' => [
            'adm4' => '35.10.19.2001',
            'wilayah_cuaca' => 'Songgon, Banyuwangi',
            'koordinat' => [
                [113.998500, -8.251200],
                [114.011200, -8.218500],
                [114.024500, -8.186200],
                [114.035200, -8.154800],
                [114.042000, -8.125000],
            ],
        ],
        'jalur-senaru-gunung-rinjani' => [
            'adm4' => '52.08.04.2001',
            'wilayah_cuaca' => 'Bayan, Lombok Utara',
            'koordinat' => [
                [116.404200, -8.303800],
                [116.411800, -8.326500],
                [116.419500, -8.351200],
                [116.427800, -8.374500],
                [116.435500, -8.393200],
            ],
        ],
        'agung-via-besakih' => [
            'adm4' => '51.07.01.2001',
            'wilayah_cuaca' => 'Rendang, Karangasem',
            'koordinat' => [
                [115.451200, -8.374200],
                [115.465800, -8.366200],
                [115.479500, -8.358500],
                [115.493200, -8.350400],
                [115.507200, -8.342500],
            ],
        ],
        'kerinci-via-kersik-tuo' => [
            'adm4' => '15.01.15.2001',
            'wilayah_cuaca' => 'Gunung Tujuh, Kerinci',
            'koordinat' => [
                [101.258800, -1.751200],
                [101.260200, -1.736800],
                [101.261800, -1.722400],
                [101.263200, -1.709500],
                [101.264400, -1.696700],
            ],
        ],
        'sibayak-via-jaranguda' => [
            'adm4' => '12.06.02.2001',
            'wilayah_cuaca' => 'Berastagi, Karo',
            'koordinat' => [
                [98.516200, 3.218500],
                [98.513500, 3.224200],
                [98.510200, 3.230500],
                [98.507100, 3.236200],
                [98.504200, 3.241400],
            ],
        ],
        'halau-halau-via-hinas-kiri' => [
            'adm4' => '63.07.09.2001',
            'wilayah_cuaca' => 'Hantakan, Hulu Sungai Tengah',
            'koordinat' => [
                [115.548200, -2.662400],
                [115.566500, -2.675200],
                [115.584200, -2.688100],
                [115.601800, -2.700500],
                [115.619400, -2.712500],
            ],
        ],
        'latimojong-via-karangan' => [
            'adm4' => '73.16.05.1001',
            'wilayah_cuaca' => 'Alla, Enrekang',
            'koordinat' => [
                [119.974200, -3.418500],
                [119.987500, -3.410200],
                [120.000800, -3.401800],
                [120.013200, -3.393500],
                [120.025800, -3.385300],
            ],
        ],
        'binaiya-via-piliana' => [
            'adm4' => '81.01.06.2001',
            'wilayah_cuaca' => 'Seram Utara, Maluku Tengah',
            'koordinat' => [
                [129.468500, -3.268200],
                [129.464800, -3.244500],
                [129.461200, -3.220800],
                [129.457800, -3.196500],
                [129.454700, -3.173300],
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

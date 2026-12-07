@php
    // distance_km di-cast 'decimal:2', jadi nilai mentahnya string ("0.00"), dan
    // (bool) "0.00" adalah true di PHP; hanya "" dan "0" yang falsy. Truthiness mentah
    // di sini berarti jalur berjarak nol tetap menulis "Jarak 0.00 km" di ringkasan
    // publik, seolah itu ukuran sungguhan. Dicast ke float dulu, baru diuji, sama seperti
    // pola yang dipakai trail-row.blade.php dan App\Http\Resources\TrailRowResource.
    //
    // Desimal jarak satu digit berkoma (TA-m6, tinjauan audit), sama dengan
    // HikingHistoryController: koma untuk desimal, titik untuk ribuan (tanjakan di bawah),
    // supaya satu kalimat tidak memakai titik untuk dua arti berbeda.
    $ringkas = $trail->name.' di '.$trail->mountain->name.', '.$trail->mountain->province.'. '
        .((float) $trail->distance_km > 0 ? 'Jarak '.number_format((float) $trail->distance_km, 1, ',', '.').' km. ' : '')
        .($trail->elevation_gain_m ? 'Tanjakan '.number_format($trail->elevation_gain_m, 0, ',', '.').' m. ' : '')
        .'Karakteristik jalur, daftar pos, dan profil elevasi.';

    $gunungTerstruktur = array_filter([
        '@type' => 'Mountain',
        'name' => $trail->mountain->name,
        'address' => [
            '@type' => 'PostalAddress',
            'addressRegion' => $trail->mountain->province,
            'addressCountry' => 'ID',
        ],
        'elevation' => ($trail->mountain->elevation_mdpl !== null && $trail->mountain->elevation_mdpl > 0)
            ? number_format($trail->mountain->elevation_mdpl, 0, ',', '.').' mdpl'
            : null,
    ], static fn ($nilai) => $nilai !== null);

    $dataTerstruktur = [
        '@context' => 'https://schema.org',
        '@graph' => [
            [
                '@type' => 'BreadcrumbList',
                'itemListElement' => [
                    [
                        '@type' => 'ListItem',
                        'position' => 1,
                        'name' => config('app.name'),
                        'item' => url('/'),
                    ],
                    [
                        '@type' => 'ListItem',
                        'position' => 2,
                        'name' => $trail->name.' ('.$trail->mountain->name.')',
                        'item' => route('public.trail', $trail),
                    ],
                ],
            ],
            [
                '@type' => 'Place',
                'name' => $trail->name,
                'description' => \Illuminate\Support\Str::limit($ringkas, 200),
                'url' => route('public.trail', $trail),
                'containedInPlace' => $gunungTerstruktur,
            ],
        ],
    ];
@endphp

<!DOCTYPE html>
<html lang="id" {{ \App\Support\ThemePreference::htmlAttribute(request()) }}>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        {{--
            Judul dan ringkasan sendiri. Mesin pencari membacanya sebelum apa pun yang
            lain, dan halaman tanpa keduanya muncul sebagai nama aplikasi berulang-ulang
            di hasil pencarian.
        --}}
        <title>{{ $trail->name }} - {{ $trail->mountain->name }}</title>
        <meta name="description" content="{{ \Illuminate\Support\Str::limit($ringkas, 155) }}">
        <link rel="canonical" href="{{ route('public.trail', $trail) }}">

        {{--
            Kartu sosial. Yang berumur pendek tetap tidak ikut (§94, §95): status resmi
            dan prakiraan cuaca hanya ada di dalam aplikasi.
        --}}
        <x-brand.head :fonts="false" />
        <meta property="og:type" content="article">
        <meta property="og:site_name" content="{{ config('app.name') }}">
        <meta property="og:title" content="{{ $trail->name }} - {{ $trail->mountain->name }}">
        <meta property="og:description" content="{{ \Illuminate\Support\Str::limit($ringkas, 155) }}">
        <meta property="og:url" content="{{ route('public.trail', $trail) }}">
        <meta property="og:image" content="{{ url('/icons/app-512.png') }}">
        <meta property="og:locale" content="id_ID">
        <meta name="twitter:card" content="summary">
        <script type="application/ld+json">{!! json_encode($dataTerstruktur, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) !!}</script>

        @vite(['resources/css/app.css'])
    </head>
    <body class="min-h-dvh bg-canvas font-sans text-primary antialiased">
        <header class="border-b border-subtle bg-surface">
            <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
                <a href="{{ url('/') }}" class="inline-flex min-h-11 items-center gap-2.5 text-primary">
                    <span class="inline-flex h-8 w-8 items-center justify-center rounded-tombol bg-brand-700 text-on-brand font-extrabold text-meta">M</span>
                    <span class="font-extrabold uppercase tracking-[0.06em] text-logo-type">{{ config('app.name') }}</span>
                </a>
                <div class="flex items-center gap-2">
                    <a href="{{ route('public.explore') }}" class="inline-flex min-h-11 items-center rounded-full px-3.5 text-kecil font-semibold text-secondary hover:bg-surface-sunken hover:text-primary">
                        Kembali ke jelajah jalur
                    </a>
                    <x-ui.button :href="route('public.mobile-app')" variant="secondary" size="sm">Pasang Mobile</x-ui.button>
                </div>
            </div>
        </header>

        <main class="mx-auto max-w-6xl px-4 py-8 sm:px-6">
            <div class="grid items-start gap-8 lg:grid-cols-12">
                <div class="space-y-6 lg:col-span-8">
                    <header class="rounded-utama border border-subtle bg-surface p-6">
                        <div class="flex flex-wrap items-center gap-2">
                            <p class="text-kecil font-bold text-brand-ink">{{ $trail->mountain->name }}, {{ $trail->mountain->province }}</p>
                            <span class="rounded-full bg-surface-sunken px-2.5 py-0.5 text-label font-bold text-secondary">
                                {{ $trail->camping_available ? 'Camping' : 'Tektok' }}
                            </span>
                            @if (\App\Support\PenjagaDataContoh::sedangDisajikan())
                                <span class="inline-flex items-center gap-1 rounded-lencana border border-dashed border-control bg-surface-sunken px-2 py-0.5 text-meta font-bold text-secondary">
                                    Data contoh
                                    <span class="sr-only">: isi halaman ini bukan data sungguhan</span>
                                </span>
                            @endif
                        </div>

                        <h1 class="mt-1 text-balance text-judul text-primary">{{ $trail->name }}</h1>

                        @if ($trail->description)
                            <p class="mt-3 text-isi text-secondary">{{ $trail->description }}</p>
                        @endif

                        <dl class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
                            <div class="rounded-kartu border border-subtle bg-surface-sunken p-3.5">
                                <dt class="text-meta text-muted">Jarak</dt>
                                <dd class="mt-1 text-subjudul font-bold text-primary">{{ (float) $trail->distance_km > 0 ? number_format((float) $trail->distance_km, 1, ',', '.').' km' : 'Belum tersedia' }}</dd>
                            </div>
                            <div class="rounded-kartu border border-subtle bg-surface-sunken p-3.5">
                                <dt class="text-meta text-muted">Tanjakan</dt>
                                <dd class="mt-1 text-subjudul font-bold text-primary">
                                    {{ $trail->elevation_gain_m ? number_format($trail->elevation_gain_m, 0, ',', '.').' m' : 'Belum tersedia' }}
                                </dd>
                            </div>
                            <div class="rounded-kartu border border-subtle bg-surface-sunken p-3.5">
                                <dt class="text-meta text-muted">Estimasi durasi</dt>
                                <dd class="mt-1 text-subjudul font-bold text-primary">
                                    {{ $trail->estimated_duration_minutes ? number_format($trail->estimated_duration_minutes / 60, 1, ',', '.').' jam' : 'Belum tersedia' }}
                                </dd>
                            </div>
                            <div class="rounded-kartu border border-subtle bg-surface-sunken p-3.5">
                                <dt class="text-meta text-muted">Tingkat teknis</dt>
                                <dd class="mt-1 text-kecil font-bold text-primary">{{ $trail->technical_demand?->label() ?? 'Belum tersedia' }}</dd>
                            </div>
                            <div class="rounded-kartu border border-subtle bg-surface-sunken p-3.5">
                                <dt class="text-meta text-muted">Navigasi</dt>
                                <dd class="mt-1 text-kecil font-bold text-primary">{{ $trail->navigation_complexity?->label() ?? 'Belum tersedia' }}</dd>
                            </div>
                            <div class="rounded-kartu border border-subtle bg-surface-sunken p-3.5">
                                <dt class="text-meta text-muted">Ketinggian puncak</dt>
                                <dd class="mt-1 text-kecil font-bold text-primary">{{ ($trail->mountain->elevation_mdpl !== null && $trail->mountain->elevation_mdpl > 0) ? number_format($trail->mountain->elevation_mdpl, 0, ',', '.').' mdpl' : 'Belum tersedia' }}</dd>
                            </div>
                        </dl>
                    </header>

                    @if ($trail->elevation_profile)
                        <section class="rounded-utama border border-subtle bg-surface p-6">
                            <h2 class="text-bagian text-primary">Profil elevasi</h2>
                            <x-ui.elevation-profile :profile="$trail->elevation_profile" class="mt-3" />
                        </section>
                    @endif

                    @if ($trail->checkpoints->isNotEmpty())
                        <section class="rounded-utama border border-subtle bg-surface p-6">
                            <h2 class="text-bagian text-primary">Titik pos sepanjang jalur</h2>
                            <x-ui.checkpoint-journey :checkpoints="$trail->checkpoints" class="mt-4 space-y-1" />
                        </section>
                    @endif
                </div>

                {{-- Kolom kanan lengket (Figma W1-03): CTA kecocokan + info data terkini + lacak GPS mobile --}}
                <aside class="space-y-4 lg:sticky lg:top-8 lg:col-span-4">
                    <section class="rounded-utama border border-subtle bg-surface p-6">
                        <h2 class="text-bagian text-primary">Cek kecocokan &amp; data terkini</h2>
                        <p class="mt-2 text-kecil text-secondary">
                            Halaman publik sengaja tidak memuat <strong>status resmi terkini</strong> maupun
                            prakiraan cuaca agar salinan mesin pencari tidak menyajikan keadaan lama.
                        </p>
                        <p class="mt-2 text-kecil text-secondary">
                            Masuk untuk menilai kecocokan terhadap pengalaman Anda, membaca kabar terbaru, atau
                            tanyakan langsung kepada pengelola kawasan dan basecamp.
                        </p>
                        <div class="mt-5 flex flex-col gap-2.5">
                            <x-ui.button :href="route('trails.fit', $trail)" class="w-full justify-center">Cek kecocokan untuk saya</x-ui.button>
                            <x-ui.button :href="route('trails.show', $trail)" variant="secondary" class="w-full justify-center">Lihat status terkini di aplikasi</x-ui.button>
                        </div>
                    </section>

                    <section class="rounded-utama border border-subtle bg-surface-inverse p-6 text-inverse">
                        <p class="text-label font-bold text-brand-300">Aplikasi Ponsel</p>
                        <h2 class="mt-1 text-subjudul text-inverse">Lacak GPS di ponsel</h2>
                        <p class="mt-2 text-kecil text-inverse/85">
                            Pasang Memount ke layar utama ponsel untuk mencatat kedatangan tiap pos dan memakai peta luring saat di gunung.
                        </p>
                        <div class="mt-4">
                            <x-ui.button :href="route('public.mobile-app')" class="w-full justify-center">Pasang Memount Mobile</x-ui.button>
                        </div>
                    </section>
                </aside>
            </div>
        </main>
    </body>
</html>

@php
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

    $fotoHero = \App\Support\MediaGunung::fotoUntuk($trail->slug.' '.$trail->mountain->slug);
    $jumlahPos = $trail->checkpoints->count();
@endphp

<!DOCTYPE html>
<html lang="id" {{ \App\Support\ThemePreference::htmlAttribute(request()) }}>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">

        <title>{{ $trail->name }} - {{ $trail->mountain->name }}</title>
        <meta name="description" content="{{ \Illuminate\Support\Str::limit($ringkas, 155) }}">
        <link rel="canonical" href="{{ route('public.trail', $trail) }}">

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
        <header class="sticky top-0 z-30 border-b border-subtle bg-surface">
            <div class="mx-auto grid h-17 max-w-[1360px] grid-cols-[1fr_auto] items-center gap-4 px-4 sm:px-6 lg:grid-cols-[1fr_auto_1fr]">
                <div class="flex items-center gap-3">
                    <a href="{{ url('/') }}" class="inline-flex min-h-11 items-center gap-2.5 text-primary">
                        <x-brand.mark class="h-9 w-9" />
                        <span class="font-extrabold uppercase tracking-[0.06em] text-logo-type">{{ config('app.name') }}</span>
                    </a>
                    @if (\App\Support\PenjagaDataContoh::sedangDisajikan())
                        <span class="inline-flex items-center gap-1 rounded-lencana border border-dashed border-control bg-surface-sunken px-2 py-0.5 text-label font-bold text-secondary">
                            Data contoh
                            <span class="sr-only">: isi halaman ini bukan data sungguhan</span>
                        </span>
                    @endif
                </div>

                <nav aria-label="Navigasi publik" class="hidden items-center justify-center gap-7 lg:flex">
                    <a href="{{ url('/') }}" class="inline-flex min-h-11 items-center px-1 text-kecil font-medium text-secondary hover:text-primary">Beranda</a>
                    <a href="{{ route('public.explore') }}" aria-current="page" class="relative inline-flex min-h-11 items-center px-1 text-kecil font-bold text-brand-ink">
                        <span>Jelajah</span>
                        <span aria-hidden="true" class="absolute inset-x-1 bottom-2 h-0.5 rounded-full bg-brand-700"></span>
                    </a>
                    <a href="{{ route('public.data-resmi') }}" class="inline-flex min-h-11 items-center px-1 text-kecil font-medium text-secondary hover:text-primary">Data resmi</a>
                    <a href="{{ route('public.mobile-app') }}" class="inline-flex min-h-11 items-center px-1 text-kecil font-medium text-secondary hover:text-primary">Aplikasi Mobile</a>
                </nav>

                <div class="flex items-center justify-end gap-2.5">
                    <a href="{{ route('login') }}" class="inline-flex min-h-11 items-center justify-center rounded-full border border-control bg-surface px-4 text-kecil font-bold text-primary hover:bg-surface-sunken hover:text-brand-ink">Masuk</a>
                    <a href="{{ route('public.mobile-app') }}" class="inline-flex min-h-11 items-center rounded-full bg-brand-700 px-5 text-kecil font-bold text-on-brand hover:bg-brand-800">
                        Pasang Mobile
                    </a>
                </div>
            </div>
        </header>

        <main class="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:py-8">
            <a href="{{ route('public.explore') }}" class="inline-flex min-h-11 items-center gap-2 rounded-tombol border border-control bg-surface-sunken px-3.5 py-2 text-kecil font-bold text-brand-ink hover:bg-brand-100 hover:text-brand-900">
                <x-ui.icon name="arrow-left" :size="16" />
                <span>Kembali ke Jelajah jalur</span>
            </a>

            <div class="mt-3 grid items-start gap-8 lg:grid-cols-12">
                {{-- Kolom utama (Figma W1-03): foto hero besar + judul + 4 metrik ikon melingkar + kartu pos horizontal --}}
                <div class="space-y-6 lg:col-span-8">
                    <div class="relative overflow-hidden rounded-utama border border-subtle bg-surface-sunken">
                        <img
                            src="{{ $fotoHero }}"
                            alt="{{ $trail->name }}, {{ $trail->mountain->name }}"
                            fetchpriority="high"
                            decoding="async"
                            class="h-64 w-full object-cover sm:h-88 lg:h-[390px]"
                        >
                        <a
                            href="{{ route('public.explore', ['q' => $trail->mountain->name, 'lapisan' => 'satelit']) }}"
                            class="absolute bottom-4 right-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-4 py-2 text-meta font-bold text-primary shadow-overlay hover:bg-surface-sunken"
                        >
                            <x-ui.icon name="map-trifold" :size="16" />
                            <span>Lihat peta</span>
                        </a>
                    </div>

                    <div>
                        <div class="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h1 class="mt-1 text-balance text-judul text-primary">{{ $trail->name }}</h1>
                                <p class="mt-1 text-isi text-secondary">
                                    {{ $trail->mountain->name }}, {{ $trail->mountain->province }}
                                    @if ($trail->mountain->elevation_mdpl !== null && $trail->mountain->elevation_mdpl > 0)
                                        · {{ number_format($trail->mountain->elevation_mdpl, 0, ',', '.') }} mdpl
                                    @endif
                                </p>
                            </div>
                            <span class="rounded-full bg-surface-sunken px-3.5 py-1.5 text-meta font-bold text-secondary">
                                {{ $trail->camping_available ? 'Camping' : 'Tektok' }}
                            </span>
                        </div>

                        @if ($trail->description)
                            <p class="mt-3 max-w-3xl text-isi text-secondary">{{ $trail->description }}</p>
                        @endif

                        {{-- 4 metrik horizontal berikon melingkar sesuai Figma W1-03 --}}
                        <dl class="mt-6 grid grid-cols-2 gap-4 border-b border-subtle pb-6 sm:grid-cols-4">
                            <div class="flex items-center gap-3">
                                <span class="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-ink">
                                    <x-ui.icon name="path" :size="20" />
                                </span>
                                <div class="min-w-0">
                                    <dt class="text-label text-muted">Jarak</dt>
                                    <dd class="text-subjudul font-extrabold text-primary">{{ (float) $trail->distance_km > 0 ? number_format((float) $trail->distance_km, 1, ',', '.').' km' : 'Belum tersedia' }}</dd>
                                </div>
                            </div>
                            <div class="flex items-center gap-3">
                                <span class="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-ink">
                                    <x-ui.icon name="mountains" :size="20" />
                                </span>
                                <div class="min-w-0">
                                    <dt class="text-label text-muted">Tanjakan</dt>
                                    <dd class="text-subjudul font-extrabold text-primary">{{ $trail->elevation_gain_m ? number_format($trail->elevation_gain_m, 0, ',', '.').' m' : 'Belum tersedia' }}</dd>
                                </div>
                            </div>
                            <div class="flex items-center gap-3">
                                <span class="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-ink">
                                    <x-ui.icon name="clock" :size="20" />
                                </span>
                                <div class="min-w-0">
                                    <dt class="text-label text-muted">Estimasi durasi</dt>
                                    <dd class="text-subjudul font-extrabold text-primary">{{ $trail->estimated_duration_minutes ? number_format($trail->estimated_duration_minutes / 60, 1, ',', '.').' jam' : 'Belum tersedia' }}</dd>
                                </div>
                            </div>
                            <div class="flex items-center gap-3">
                                <span class="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-warn-50 text-warn-900">
                                    <x-ui.icon name="map-pin" :size="20" />
                                </span>
                                <div class="min-w-0">
                                    <dt class="text-label text-muted">Ketinggian puncak</dt>
                                    <dd class="text-subjudul font-extrabold text-primary">{{ ($trail->mountain->elevation_mdpl !== null && $trail->mountain->elevation_mdpl > 0) ? number_format($trail->mountain->elevation_mdpl, 0, ',', '.').' mdpl' : 'Belum tersedia' }}</dd>
                                </div>
                            </div>
                        </dl>

                        <dl class="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-meta text-secondary">
                            <div class="flex items-center gap-1.5">
                                <dt class="text-muted">Tingkat teknis:</dt>
                                <dd class="font-bold text-primary">{{ $trail->technical_demand?->label() ?? 'Belum tersedia' }}</dd>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <dt class="text-muted">Navigasi:</dt>
                                <dd class="font-bold text-primary">{{ $trail->navigation_complexity?->label() ?? 'Belum tersedia' }}</dd>
                            </div>
                            <div class="flex items-center gap-1.5">
                                <dt class="text-muted">Titik pos:</dt>
                                <dd class="font-bold text-primary">{{ $jumlahPos > 0 ? $jumlahPos.' pos' : 'Belum tersedia' }}</dd>
                            </div>
                        </dl>
                    </div>

                    @if ($trail->checkpoints->isNotEmpty())
                        <section aria-labelledby="judul-pos">
                            <h2 id="judul-pos" class="text-bagian font-extrabold text-primary">Titik pos sepanjang jalur</h2>
                            <ol class="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                                @foreach ($trail->checkpoints as $pos)
                                    @php
                                        $puncak = $loop->last || ($pos->checkpoint_type?->value === 'SUMMIT');
                                    @endphp
                                    <li class="flex items-start gap-3 rounded-kartu border border-subtle bg-surface p-4">
                                        <span aria-hidden="true" class="mt-1.5 size-2.5 shrink-0 rounded-full {{ $puncak ? 'bg-aksen-pos' : 'bg-brand-700' }}"></span>
                                        <div class="min-w-0">
                                            <p class="text-kecil font-bold text-primary">{{ $pos->name }}</p>
                                            <p class="mt-0.5 text-label text-muted">
                                                {{ $pos->elevation_m ? number_format($pos->elevation_m, 0, ',', '.').' mdpl' : ($pos->checkpoint_type?->label() ?? 'Pos jalur') }}
                                            </p>
                                        </div>
                                    </li>
                                @endforeach
                            </ol>
                        </section>
                    @endif

                    @if ($trail->elevation_profile)
                        <section class="rounded-utama border border-subtle bg-surface p-6">
                            <h2 class="text-bagian font-extrabold text-primary">Profil elevasi</h2>
                            <x-ui.elevation-profile :profile="$trail->elevation_profile" class="mt-3" />
                        </section>
                    @endif
                </div>

                {{-- Kolom kanan lengket (Figma W1-03): Cek kecocokan & data terkini + QR Lacak GPS di ponsel --}}
                <aside class="lg:sticky lg:top-24 lg:col-span-4">
                    <section class="rounded-utama border border-subtle bg-surface p-6">
                        <h2 class="text-judul-kartu text-primary">Cek kecocokan &amp; data terkini</h2>
                        <p class="mt-2 text-kecil text-secondary">
                            Halaman publik sengaja tidak memuat <strong>status resmi terkini</strong> maupun
                            prakiraan cuaca agar salinan mesin pencari tidak menyajikan keadaan lama.
                        </p>
                        <p class="mt-2 text-kecil text-secondary">
                            Masuk untuk melihat penilaian Route Fit, status resmi pengelola balai, dan cuaca wilayah BMKG.
                        </p>

                        <div class="mt-5 flex flex-col gap-2.5">
                            <x-ui.button :href="route('trails.fit', $trail)" class="w-full justify-center">Cek kecocokan untuk saya</x-ui.button>
                            <x-ui.button :href="route('trails.show', $trail)" variant="secondary" class="w-full justify-center">Lihat detail lengkap di aplikasi</x-ui.button>
                        </div>

                        <div class="mt-6 flex items-start gap-4 border-t border-subtle pt-5">
                            <div class="shrink-0 rounded-control border border-subtle bg-surface-sunken p-2 text-primary" aria-hidden="true">
                                <svg viewBox="0 0 44 44" class="size-16" fill="currentColor">
                                    <rect x="2" y="2" width="12" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="3" />
                                    <rect x="6" y="6" width="4" height="4" />
                                    <rect x="30" y="2" width="12" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="3" />
                                    <rect x="34" y="6" width="4" height="4" />
                                    <rect x="2" y="30" width="12" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="3" />
                                    <rect x="6" y="34" width="4" height="4" />
                                    <rect x="18" y="4" width="4" height="4" />
                                    <rect x="22" y="10" width="4" height="4" />
                                    <rect x="18" y="18" width="8" height="8" rx="1" />
                                    <rect x="6" y="20" width="6" height="4" />
                                    <rect x="30" y="18" width="4" height="6" />
                                    <rect x="36" y="22" width="6" height="4" />
                                    <rect x="20" y="30" width="6" height="4" />
                                    <rect x="28" y="30" width="4" height="12" />
                                    <rect x="36" y="32" width="6" height="4" />
                                    <rect x="18" y="38" width="6" height="4" />
                                    <rect x="36" y="38" width="6" height="4" />
                                </svg>
                            </div>
                            <div class="min-w-0">
                                <h3 class="text-subjudul font-bold text-primary">Lacak GPS di ponsel</h3>
                                <p class="mt-1 text-meta text-secondary">
                                    Pasang langsung aplikasi mobile untuk mulai rekam jalur GPS dan peta luring di gunung.
                                </p>
                                <x-ui.button variant="ghost" size="sm" :href="route('public.mobile-app')" class="mt-3">
                                    Lihat panduan pasang
                                </x-ui.button>
                            </div>
                        </div>
                    </section>
                </aside>
            </div>
        </main>
    </body>
</html>

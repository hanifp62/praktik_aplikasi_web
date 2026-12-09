import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { PetaVisualInteraktif, type PinPetaVisual } from '@/components/peta/PetaVisualInteraktif';
import { kotakDari, usePetaDasar, type LapisanPeta, type Pustaka } from '@/components/peta/usePetaDasar';
import { WadahPeta } from '@/components/peta/WadahPeta';
import { warnaToken } from '@/components/peta/warnaToken';
import type { FiturPeta } from '@/components/trails/types';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { PublicLayout } from '@/layouts/PublicLayout';
import { kelas } from '@/lib/kelas';
import { fotoGunung } from '@/lib/mediaGunung';
import { login } from '@/routes';
import { index as trailsIndex } from '@/routes/trails';
import type { PropsBersama } from '@/types';

interface JalurPublik {
    id: number;
    slug: string;
    nama: string;
    gunung: string;
    provinsi: string;
    mdpl: string | null;
    jarakKm: string | null;
    tanjakanM: string | null;
    durasi: string | null;
    gaya: string;
    teknis: string | null;
    panduanPemula?: string;
    jumlahPos: number;
    foto?: string | null;
    url: string;
    urlMasukDetail: string;
    urlCekKecocokan?: string;
}

type ExploreProps = PropsBersama & {
    jalur: JalurPublik[];
    petaSebaran: FiturPeta[];
    daftarWilayah?: string[];
    saringan: {
        q: string;
        region?: string;
        gaya: string;
        lapisan: LapisanPeta;
        kecocokanDiminta?: string | null;
    };
};

const batasDari = (maplibregl: Pustaka, fitur: FiturPeta[]) => kotakDari(maplibregl, fitur.flatMap((f) => f.geometri.coordinates));

/**
 * Halaman Jelajah publik split-view yang selaras penuh dengan Jelajah terautentikasi:
 * pencarian, filter Semua / Tektok / Camping, pemilih daerah, kartu jalur interaktif dengan
 * dua tombol aksi, dan peta Satelit | Topografi dengan pin gunung serta panel detail jalur.
 * Tanpa status resmi berumur pendek, cuaca BMKG, atau data pribadi (§94, §95).
 */
export default function Explore() {
    const { auth, jalur, petaSebaran, daftarWilayah = [], saringan } = usePage<ExploreProps>().props;
    const [kataKunci, setKataKunci] = useState(saringan.q);
    const [lapisan, setLapisan] = useState<LapisanPeta>(saringan.lapisan);
    const [terpilih, setTerpilih] = useState<number | null>(jalur[0]?.id ?? null);
    const [tampilanPonsel, setTampilanPonsel] = useState<'daftar' | 'peta'>('daftar');
    const [mencari, setMencari] = useState(false);

    const wilayahAktif = saringan.region ?? '';
    const pakaiMapLibre = petaSebaran.length > 0;
    const wadahPeta = useRef<HTMLDivElement>(null);
    const sudahDipaskan = useRef(false);
    const penandaRef = useRef<Array<{ id: number; marker: import('maplibre-gl').Marker; tombol: HTMLButtonElement }>>([]);

    const { peta: instansi, pustaka, siap, gagal } = usePetaDasar(wadahPeta, {
        lapisan,
        saatSiap: (peta) => {
            sudahDipaskan.current = false;
            const kosong = { type: 'FeatureCollection' as const, features: [] };
            peta.addSource('jalur-publik', { type: 'geojson', data: kosong, promoteId: 'id' });
            peta.addSource('awal-publik', { type: 'geojson', data: kosong, promoteId: 'id' });

            const tepi = warnaToken('--surface', '#ffffff');
            const warnaUtama = warnaToken('--brand-ink', 'rgb(35, 79, 50)');

            peta.addLayer({
                id: 'jalur-publik-tepi',
                type: 'line',
                source: 'jalur-publik',
                layout: { 'line-cap': 'round', 'line-join': 'round' },
                paint: { 'line-color': tepi, 'line-width': 7 },
            });
            peta.addLayer({
                id: 'jalur-publik-garis',
                type: 'line',
                source: 'jalur-publik',
                layout: { 'line-cap': 'round', 'line-join': 'round' },
                paint: { 'line-color': warnaUtama, 'line-width': 4 },
            });
            peta.addLayer({
                id: 'jalur-publik-awal',
                type: 'circle',
                source: 'awal-publik',
                paint: { 'circle-radius': 6, 'circle-color': warnaUtama, 'circle-stroke-color': tepi, 'circle-stroke-width': 2 },
            });

            peta.on('click', (e) => {
                const fiturKlik = peta.queryRenderedFeatures(e.point, { layers: ['jalur-publik-awal', 'jalur-publik-garis'] })[0];
                if (fiturKlik?.properties?.id) {
                    setTerpilih(Number(fiturKlik.properties.id));
                }
            });

            for (const namaLapisan of ['jalur-publik-awal', 'jalur-publik-garis']) {
                peta.on('mouseenter', namaLapisan, () => {
                    peta.getCanvas().style.cursor = 'pointer';
                });
                peta.on('mouseleave', namaLapisan, () => {
                    peta.getCanvas().style.cursor = '';
                });
            }
        },
    });

    useEffect(() => {
        const peta = instansi.current;
        const maplibregl = pustaka.current;
        if (!siap || !peta || !maplibregl || !pakaiMapLibre) {
            return;
        }

        const sumberJalur = peta.getSource('jalur-publik') as import('maplibre-gl').GeoJSONSource | undefined;
        const sumberAwal = peta.getSource('awal-publik') as import('maplibre-gl').GeoJSONSource | undefined;

        sumberJalur?.setData({
            type: 'FeatureCollection',
            features: petaSebaran.map((f) => ({
                type: 'Feature' as const,
                id: f.id,
                properties: { id: f.id },
                geometry: f.geometri,
            })),
        });

        sumberAwal?.setData({
            type: 'FeatureCollection',
            features: petaSebaran.map((f) => ({
                type: 'Feature' as const,
                id: f.id,
                properties: { id: f.id },
                geometry: { type: 'Point' as const, coordinates: f.awal },
            })),
        });

        for (const item of penandaRef.current) {
            item.marker.remove();
        }
        penandaRef.current = [];

        const petaJalurById = new Map(jalur.map((j) => [j.id, j]));

        const gunungTerlihat = new Set<string>();
        for (const f of petaSebaran) {
            const info = petaJalurById.get(f.id);
            if (!info) continue;
            const pendek = info.gunung.replace(/^Gunung\s+/i, '');
            const kunciGunung = pendek.toLowerCase();
            if (gunungTerlihat.has(kunciGunung)) continue;
            gunungTerlihat.add(kunciGunung);
            const tinggi = info.mdpl ? info.mdpl.replace(/\s*mdpl/i, ' m') : '';

            const tombol = document.createElement('button');
            tombol.type = 'button';
            tombol.className = 'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-2 text-label font-bold shadow-overlay transition-transform cursor-pointer hover:scale-105';
            tombol.style.backgroundColor = 'rgb(var(--surface))';
            tombol.style.color = 'rgb(var(--text-primary))';
            tombol.style.borderColor = 'rgb(var(--border-subtle))';
            tombol.setAttribute('aria-label', info.nama);

            const titik = document.createElement('span');
            titik.className = 'inline-block size-2 shrink-0 rounded-full';
            titik.style.backgroundColor = '#D99B26';

            const teks = document.createElement('span');
            teks.textContent = tinggi ? `${pendek} · ${tinggi}` : pendek;

            tombol.appendChild(titik);
            tombol.appendChild(teks);
            tombol.addEventListener('click', (e) => {
                e.stopPropagation();
                setTerpilih(f.id);
                peta.fitBounds(batasDari(maplibregl, [f]), { padding: 64, maxZoom: 13 });
            });

            const marker = new maplibregl.Marker({ element: tombol, anchor: 'bottom' }).setLngLat(f.awal).addTo(peta);
            penandaRef.current.push({ id: f.id, marker, tombol });
        }

        if (petaSebaran.length > 0 && !sudahDipaskan.current) {
            peta.fitBounds(batasDari(maplibregl, petaSebaran), { padding: 48, maxZoom: 12, duration: 0 });
            sudahDipaskan.current = true;
        }

        return () => {
            for (const item of penandaRef.current) {
                item.marker.remove();
            }
            penandaRef.current = [];
        };
    }, [petaSebaran, jalur, siap, instansi, pustaka, pakaiMapLibre]);

    useEffect(() => {
        for (const item of penandaRef.current) {
            const aktif = item.id === terpilih;
            item.tombol.style.backgroundColor = aktif ? 'rgb(var(--brand-700))' : 'rgb(var(--surface))';
            item.tombol.style.color = aktif ? 'rgb(var(--on-brand))' : 'rgb(var(--text-primary))';
            item.tombol.style.borderColor = aktif ? 'rgb(var(--brand-700))' : 'rgb(var(--border-subtle))';
            item.tombol.style.zIndex = aktif ? '20' : '10';
        }
    }, [terpilih, siap, petaSebaran]);

    useEffect(() => {
        setKataKunci(saringan.q);
    }, [saringan.q]);

    useEffect(() => {
        setTerpilih((sekarang) => (jalur.some((j) => j.id === sekarang) ? sekarang : (jalur[0]?.id ?? null)));
        sudahDipaskan.current = false;
    }, [jalur]);

    useEffect(() => {
        if (tampilanPonsel === 'peta') {
            requestAnimationFrame(() => instansi.current?.resize());
        }
    }, [tampilanPonsel, instansi]);

    const fokusJalurDiPeta = (id: number) => {
        setTerpilih(id);
        const fitur = petaSebaran.find((f) => f.id === id);
        const peta = instansi.current;
        const maplibregl = pustaka.current;
        if (fitur && peta && maplibregl) {
            peta.fitBounds(batasDari(maplibregl, [fitur]), { padding: 56, maxZoom: 13 });
        }
    };

    const pasSemuaJalur = () => {
        const peta = instansi.current;
        const maplibregl = pustaka.current;
        if (peta && maplibregl && petaSebaran.length > 0) {
            peta.fitBounds(batasDari(maplibregl, petaSebaran), { padding: 48, maxZoom: 12, duration: 400 });
        }
    };

    const terapkanSaringan = (gayaBaru: string, kataBaru = kataKunci, wilayahBaru = wilayahAktif) => {
        const parameter: Record<string, string> = {};
        if (kataBaru.trim() !== '') parameter.q = kataBaru.trim();
        if (gayaBaru !== '') parameter.gaya = gayaBaru;
        if (wilayahBaru !== '') parameter.region = wilayahBaru;
        if (lapisan === 'topografi') parameter.lapisan = 'topografi';

        setMencari(true);
        router.get('/jelajah', parameter, { preserveScroll: true, onFinish: () => setMencari(false) });
    };

    const saatCari = (e: FormEvent) => {
        e.preventDefault();
        terapkanSaringan(saringan.gaya, kataKunci, wilayahAktif);
    };

    const pratinjauAktif = jalur.find((j) => j.id === terpilih) ?? jalur[0] ?? null;

    const pinVisual: PinPetaVisual[] = jalur.map((item) => {
        const pendekGunung = item.gunung.replace(/^Gunung\s+/i, '');
        const tinggiRingkas = item.mdpl ? item.mdpl.replace(/\s*mdpl/i, ' m') : null;
        return {
            id: item.id,
            slug: item.slug,
            nama: item.nama,
            labelPin: tinggiRingkas ? `${pendekGunung} · ${tinggiRingkas}` : pendekGunung,
            gunung: item.gunung,
            gaya: item.gaya,
            teknis: item.teknis,
            panduanPemula: item.panduanPemula,
            ringkasan:
                [item.jarakKm, item.tanjakanM ? `↑${item.tanjakanM}` : null, item.durasi].filter(Boolean).join(' · ') ||
                item.provinsi,
            url: item.url,
            foto: item.foto,
            labelAksi: 'Lihat detail jalur',
            urlSekunder: auth.user ? item.urlMasukDetail : (item.urlCekKecocokan ?? item.urlMasukDetail),
            labelSekunder: auth.user ? 'Buka di akun' : 'Cek kecocokan',
            warnaTitik: 'buka',
        };
    });

    return (
        <PublicLayout aktif="jelajah" lebarPenuh>
            <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
                <div className="flex items-center justify-between gap-3 lg:hidden">
                    <h1 className="text-judul-kartu text-primary">Jelajah jalur</h1>
                    <div role="group" aria-label="Tampilan jelajah" className="inline-flex rounded-full border border-subtle bg-surface-sunken p-1">
                        {(['daftar', 'peta'] as const).map((mode) => (
                            <button
                                key={mode}
                                type="button"
                                aria-pressed={tampilanPonsel === mode}
                                onClick={() => setTampilanPonsel(mode)}
                                className={kelas(
                                    'min-h-11 rounded-full px-4 text-meta font-semibold',
                                    tampilanPonsel === mode ? 'bg-brand-700 text-on-brand' : 'text-secondary',
                                    fokusTerlihat,
                                )}
                            >
                                {mode === 'daftar' ? 'Daftar' : 'Peta'}
                            </button>
                        ))}
                    </div>
                </div>

                <h1 className="sr-only lg:not-sr-only lg:sr-only">Jelajah jalur Indonesia</h1>

                <div className="mt-4 grid gap-5 lg:mt-0 lg:grid-cols-12">
                    {/* Kolom kiri: pencarian, filter Semua / Tektok / Camping, daerah, kartu interaktif */}
                    <section
                        aria-label="Daftar jalur publik"
                        className={kelas('space-y-3.5 lg:col-span-4', tampilanPonsel === 'peta' && 'hidden lg:block')}
                    >
                        <form onSubmit={saatCari} className="relative">
                            <Icon name="magnifying-glass" size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                            <input
                                type="search"
                                value={kataKunci}
                                onChange={(e) => setKataKunci(e.target.value)}
                                aria-label="Cari gunung atau nama jalur"
                                placeholder="Cari gunung atau nama jalur..."
                                className="min-h-11 w-full rounded-full border border-subtle bg-surface py-2.5 pl-11 pr-20 text-kecil text-primary placeholder:text-muted focus:border-brand-600 focus:ring-2 focus:ring-brand-600"
                            />
                            <button
                                type="submit"
                                disabled={mencari}
                                className={kelas(
                                    'absolute right-0.5 top-1/2 inline-flex min-h-11 -translate-y-1/2 items-center rounded-full bg-surface-sunken px-4 text-label font-bold text-primary hover:bg-brand-100 hover:text-brand-900',
                                    fokusTerlihat,
                                )}
                            >
                                Cari
                            </button>
                        </form>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div role="group" aria-label="Saring gaya pendakian" className="flex flex-wrap gap-2">
                                {[
                                    { nilai: '', label: 'Semua' },
                                    { nilai: 'TEKTOK', label: 'Tektok' },
                                    { nilai: 'CAMPING', label: 'Camping' },
                                ].map((item) => {
                                    const aktif = saringan.gaya === item.nilai;
                                    return (
                                        <button
                                            key={item.label}
                                            type="button"
                                            aria-pressed={aktif}
                                            onClick={() => terapkanSaringan(item.nilai)}
                                            className={kelas(
                                                'min-h-11 rounded-full border px-4 text-meta font-semibold transition-colors',
                                                aktif
                                                    ? 'border-brand-700 bg-brand-700 text-on-brand'
                                                    : 'border-subtle bg-surface text-secondary hover:border-control hover:text-primary',
                                                fokusTerlihat,
                                                umpanTekan,
                                            )}
                                        >
                                            {item.label}
                                        </button>
                                    );
                                })}
                            </div>
                            <span className="text-label text-secondary">
                                <span data-angka="" className="font-bold text-primary">{jalur.length}</span> jalur
                            </span>
                        </div>

                        {daftarWilayah.length > 0 ? (
                            <div role="group" aria-label="Saring daerah pendakian" className="flex flex-wrap gap-1.5">
                                <button
                                    type="button"
                                    aria-pressed={wilayahAktif === ''}
                                    onClick={() => terapkanSaringan(saringan.gaya, kataKunci, '')}
                                    className={kelas(
                                        'min-h-11 rounded-full border px-3 text-label font-semibold transition-colors',
                                        wilayahAktif === ''
                                            ? 'border-brand-700 bg-brand-700 text-on-brand'
                                            : 'border-subtle bg-surface text-secondary hover:border-control hover:text-primary',
                                        fokusTerlihat,
                                        umpanTekan,
                                    )}
                                >
                                    Semua daerah
                                </button>
                                {daftarWilayah.map((provinsi) => {
                                    const aktif = wilayahAktif === provinsi;
                                    return (
                                        <button
                                            key={provinsi}
                                            type="button"
                                            aria-pressed={aktif}
                                            onClick={() => terapkanSaringan(saringan.gaya, kataKunci, aktif ? '' : provinsi)}
                                            className={kelas(
                                                'min-h-11 rounded-full border px-3 text-label font-semibold transition-colors',
                                                aktif
                                                    ? 'border-brand-700 bg-brand-700 text-on-brand'
                                                    : 'border-subtle bg-surface text-secondary hover:border-control hover:text-primary',
                                                fokusTerlihat,
                                                umpanTekan,
                                            )}
                                        >
                                            {provinsi}
                                        </button>
                                    );
                                })}
                            </div>
                        ) : null}

                        {auth.user ? (
                            <div className="flex items-center justify-between gap-3 rounded-kartu bg-brand-50 px-4 py-3">
                                <p className="min-w-0 text-meta font-semibold text-brand-900">
                                    Lihat kecocokan personal, cuaca BMKG, dan status balai
                                </p>
                                <Button size="sm" href={trailsIndex.url()} className="shrink-0 rounded-full!">
                                    Buka Jelajah &amp; peta
                                </Button>
                            </div>
                        ) : (
                            <div className="flex items-center justify-between gap-3 rounded-kartu bg-brand-50 px-4 py-3">
                                <p className="min-w-0 text-meta font-semibold text-brand-900">
                                    {saringan.kecocokanDiminta
                                        ? `Filter "${saringan.kecocokanDiminta}" butuh akun`
                                        : 'Masuk untuk kecocokan, cuaca BMKG & status balai'}
                                </p>
                                <Button size="sm" href={login.url()} className="shrink-0 rounded-full! px-4!">
                                    Masuk
                                </Button>
                            </div>
                        )}

                        {jalur.length === 0 ? (
                            <div className="rounded-utama border border-subtle bg-surface p-6 text-center">
                                <p className="text-subjudul font-bold text-primary">Belum ada jalur yang cocok</p>
                                <p className="mt-1 text-kecil text-secondary">Coba ubah kata pencarian, ganti daerah, atau pilih Semua gaya pendakian.</p>
                                <div className="mt-4">
                                    <Button variant="secondary" size="sm" onClick={() => terapkanSaringan('', '', '')} className="rounded-full!">
                                        Reset saringan
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <ul className="space-y-3">
                                {jalur.map((item) => {
                                    const dipilih = pratinjauAktif?.id === item.id;
                                    const metrik = [item.jarakKm, item.tanjakanM ? `↑${item.tanjakanM}` : null, item.durasi].filter(Boolean);
                                    const foto = fotoGunung(item.slug || item.gunung, item.foto);

                                    return (
                                        <li key={item.id}>
                                            <article
                                                onClick={() => fokusJalurDiPeta(item.id)}
                                                className={kelas(
                                                    'cursor-pointer rounded-utama border bg-surface p-3.5 transition-colors',
                                                    dipilih ? 'border-brand-700 bg-brand-50/40' : 'border-subtle hover:border-control',
                                                )}
                                            >
                                                <div className="flex items-start gap-3.5">
                                                    <img
                                                        src={foto}
                                                        alt={`${item.nama}, ${item.gunung}`}
                                                        loading="lazy"
                                                        decoding="async"
                                                        className="h-22 w-24 shrink-0 rounded-kartu object-cover"
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <h2 className="text-kecil font-extrabold text-primary">
                                                                <Link
                                                                    href={item.url}
                                                                    onClick={(e) => e.stopPropagation()}
                                                                    className={kelas('inline-flex min-h-8 items-center hover:text-brand-ink hover:underline', fokusTerlihat)}
                                                                >
                                                                    {item.nama}
                                                                </Link>
                                                            </h2>
                                                            <span className="shrink-0 rounded-full bg-surface-sunken px-2.5 py-0.5 text-label font-semibold text-secondary">
                                                                {item.gaya}
                                                            </span>
                                                        </div>
                                                        <p className="mt-0.5 text-label text-muted">
                                                            {[item.gunung, item.provinsi, item.mdpl].filter(Boolean).join(' · ')}
                                                        </p>
                                                        {metrik.length > 0 ? (
                                                            <p data-angka="" className="mt-1.5 text-meta font-semibold text-primary">
                                                                {metrik.join(' · ')}
                                                            </p>
                                                        ) : null}
                                                        {item.teknis ? (
                                                            <p className="mt-1 text-label text-secondary">
                                                                Tingkat teknis: <span className="font-semibold text-primary">{item.teknis}</span>
                                                            </p>
                                                        ) : null}
                                                    </div>
                                                </div>
                                                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-subtle pt-3" onClick={(e) => e.stopPropagation()}>
                                                    <Button href={item.url} size="sm" variant="secondary" className="min-h-11 flex-1 rounded-full!">
                                                        Detail jalur
                                                    </Button>
                                                    <Button
                                                        href={auth.user ? item.urlMasukDetail : (item.urlCekKecocokan ?? item.urlMasukDetail)}
                                                        size="sm"
                                                        variant="primary"
                                                        className="min-h-11 flex-1 rounded-full!"
                                                    >
                                                        {auth.user ? 'Buka di akun' : 'Cek kecocokan'}
                                                    </Button>
                                                </div>
                                            </article>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>

                    {/* Kolom kanan: peta penuh lengket Satelit | Topografi + panel pratinjau informatif */}
                    <section
                        aria-label="Peta interaktif jalur publik"
                        className={kelas(
                            'lg:sticky lg:top-21 lg:col-span-8 lg:h-[calc(100dvh-6.75rem)]',
                            tampilanPonsel === 'daftar' && 'hidden lg:flex lg:flex-col',
                        )}
                    >
                        <div className="flex h-[68dvh] flex-col lg:h-full">
                            {pakaiMapLibre && !gagal ? (
                                <WadahPeta
                                    wadahRef={wadahPeta}
                                    label="Peta jelajah jalur publik"
                                    gagal={gagal}
                                    lapisan={lapisan}
                                    ukuran="min-h-0 flex-1"
                                    cadangan="Daftar jalur tetap dapat dibuka di sebelah kiri."
                                >
                                    <div className="pointer-events-none absolute right-14 top-4 z-10 flex flex-wrap items-center justify-end gap-2">
                                        {petaSebaran.length > 1 ? (
                                            <button
                                                type="button"
                                                onClick={pasSemuaJalur}
                                                className={kelas(
                                                    'pointer-events-auto min-h-11 rounded-full border border-subtle bg-surface/95 px-4 text-meta font-semibold text-primary shadow-overlay transition-colors hover:border-control hover:bg-surface',
                                                    fokusTerlihat,
                                                    umpanTekan,
                                                )}
                                            >
                                                Lihat semua
                                            </button>
                                        ) : null}
                                        <div
                                            role="group"
                                            aria-label="Lapisan peta"
                                            className="pointer-events-auto inline-flex items-center rounded-full border border-subtle bg-surface/95 p-1 shadow-overlay"
                                        >
                                            {(['satelit', 'topografi'] as const).map((mode) => {
                                                const aktif = lapisan === mode;
                                                return (
                                                    <button
                                                        key={mode}
                                                        type="button"
                                                        aria-pressed={aktif}
                                                        onClick={() => {
                                                            sudahDipaskan.current = false;
                                                            setLapisan(mode);
                                                        }}
                                                        className={kelas(
                                                            'min-h-11 rounded-full px-4 text-meta font-semibold transition-colors',
                                                            aktif ? 'bg-brand-700 text-on-brand' : 'text-secondary hover:text-primary',
                                                            fokusTerlihat,
                                                            umpanTekan,
                                                        )}
                                                    >
                                                        {mode === 'satelit' ? 'Satelit' : 'Topografi'}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {pratinjauAktif ? (
                                        <div className="absolute inset-x-4 bottom-4 z-10 rounded-utama border border-subtle bg-surface/95 p-4 shadow-overlay">
                                            <div className="flex flex-wrap items-start justify-between gap-4">
                                                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                                                    <img
                                                        src={fotoGunung(pratinjauAktif.slug || pratinjauAktif.gunung, pratinjauAktif.foto)}
                                                        alt=""
                                                        aria-hidden="true"
                                                        className="h-16 w-20 shrink-0 rounded-control object-cover"
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <p className="text-subjudul font-extrabold text-primary">{pratinjauAktif.nama}</p>
                                                            <span className="rounded-full bg-surface-sunken px-2.5 py-0.5 text-label font-semibold text-secondary">
                                                                {pratinjauAktif.gaya}
                                                            </span>
                                                            {pratinjauAktif.teknis ? (
                                                                <span className="rounded-full border border-subtle bg-surface px-2.5 py-0.5 text-label text-secondary">
                                                                    Teknis: {pratinjauAktif.teknis}
                                                                </span>
                                                            ) : null}
                                                        </div>
                                                        <p data-angka="" className="mt-0.5 text-meta font-semibold text-secondary">
                                                            {[
                                                                pratinjauAktif.jarakKm,
                                                                pratinjauAktif.tanjakanM ? `↑${pratinjauAktif.tanjakanM}` : null,
                                                                pratinjauAktif.durasi,
                                                            ]
                                                                .filter(Boolean)
                                                                .join(' · ') || pratinjauAktif.provinsi}
                                                        </p>
                                                        {pratinjauAktif.panduanPemula ? (
                                                            <p className="mt-1.5 text-label leading-relaxed text-secondary">
                                                                {pratinjauAktif.panduanPemula}
                                                            </p>
                                                        ) : null}
                                                    </div>
                                                </div>
                                                <div className="flex shrink-0 flex-wrap items-center gap-2">
                                                    <Button size="sm" variant="secondary" href={pratinjauAktif.url} className="min-h-11 rounded-full! px-4!">
                                                        Lihat detail jalur
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="primary"
                                                        href={auth.user ? pratinjauAktif.urlMasukDetail : (pratinjauAktif.urlCekKecocokan ?? pratinjauAktif.urlMasukDetail)}
                                                        className="min-h-11 rounded-full! px-4!"
                                                    >
                                                        {auth.user ? 'Buka di akun' : 'Cek kecocokan'}
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    ) : null}
                                </WadahPeta>
                            ) : (
                                <PetaVisualInteraktif
                                    pin={pinVisual}
                                    terpilihId={terpilih}
                                    onPilih={(id) => setTerpilih(id)}
                                    lapisan={lapisan}
                                    onUbahLapisan={(mode) => setLapisan(mode)}
                                    labelAria="Peta jelajah jalur publik"
                                />
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </PublicLayout>
    );
}

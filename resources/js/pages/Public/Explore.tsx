import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { kotakDari, usePetaDasar, type LapisanPeta, type Pustaka } from '@/components/peta/usePetaDasar';
import { WadahPeta } from '@/components/peta/WadahPeta';
import { warnaToken } from '@/components/peta/warnaToken';
import type { FiturPeta } from '@/components/trails/types';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { VisualGunung, type TitikElevasiRingkas } from '@/components/ui/VisualGunung';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { PublicLayout } from '@/layouts/PublicLayout';
import { kelas } from '@/lib/kelas';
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
    jumlahPos: number;
    profilElevasi: TitikElevasiRingkas[] | null;
    url: string;
    urlMasukDetail: string;
}

type ExploreProps = PropsBersama & {
    jalur: JalurPublik[];
    petaSebaran: FiturPeta[];
    saringan: {
        q: string;
        gaya: string;
        lapisan: LapisanPeta;
        kecocokanDiminta?: string | null;
    };
};

const batasDari = (maplibregl: Pustaka, fitur: FiturPeta[]) => kotakDari(maplibregl, fitur.flatMap((f) => f.geometri.coordinates));

/**
 * Halaman Jelajah publik split-view (Figma W1-02 dan W5): daftar jalur Indonesia di
 * sebelah kiri dengan saringan cepat (Semua, Tektok, Camping) dan peta interaktif
 * Satelit | Topografi di sebelah kanan. Tanpa status resmi atau cuaca (§94, §95).
 */
export default function Explore() {
    const { auth, jalur, petaSebaran, saringan } = usePage<ExploreProps>().props;
    const [kataKunci, setKataKunci] = useState(saringan.q);
    const [lapisan, setLapisan] = useState<LapisanPeta>(saringan.lapisan);
    const [terpilih, setTerpilih] = useState<number | null>(jalur[0]?.id ?? null);
    const [tampilanPonsel, setTampilanPonsel] = useState<'daftar' | 'peta'>('daftar');
    const [mencari, setMencari] = useState(false);

    const wadahPeta = useRef<HTMLDivElement>(null);
    const sudahDipaskan = useRef(false);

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
        if (!siap || !peta || !maplibregl) {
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

        if (petaSebaran.length > 0 && !sudahDipaskan.current) {
            peta.fitBounds(batasDari(maplibregl, petaSebaran), { padding: 48, maxZoom: 13, duration: 0 });
            sudahDipaskan.current = true;
        }
    }, [petaSebaran, siap, instansi, pustaka]);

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

    const terapkanSaringan = (gayaBaru: string, kataBaru = kataKunci) => {
        const parameter: Record<string, string> = {};
        if (kataBaru.trim() !== '') parameter.q = kataBaru.trim();
        if (gayaBaru !== '') parameter.gaya = gayaBaru;
        if (lapisan === 'satelit') parameter.lapisan = 'satelit';

        setMencari(true);
        router.get('/jelajah', parameter, { preserveScroll: true, onFinish: () => setMencari(false) });
    };

    const saatCari = (e: FormEvent) => {
        e.preventDefault();
        terapkanSaringan(saringan.gaya, kataKunci);
    };

    const pratinjauAktif = jalur.find((j) => j.id === terpilih) ?? jalur[0] ?? null;

    return (
        <PublicLayout aktif="jelajah" lebarPenuh>
            <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-judul text-primary">Jelajah jalur Indonesia</h1>
                        <p className="mt-1 text-kecil text-secondary">
                            {jalur.length} jalur terbit ditemukan. Klik jalur untuk melihat posisi dan pratinjau elevasinya di peta.
                        </p>
                    </div>
                    <div className="flex items-center gap-2 lg:hidden">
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
                </div>

                <div className="mt-5 grid gap-5 lg:grid-cols-12">
                    {/* Kolom kiri: pencarian, filter cepat, banner masuk, dan daftar jalur */}
                    <section
                        aria-label="Daftar jalur publik"
                        className={kelas('space-y-4 lg:col-span-5', tampilanPonsel === 'peta' && 'hidden lg:block')}
                    >
                        <form onSubmit={saatCari} className="flex gap-2">
                            <div className="relative flex-1">
                                <Icon name="magnifying-glass" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                                <input
                                    type="search"
                                    value={kataKunci}
                                    onChange={(e) => setKataKunci(e.target.value)}
                                    aria-label="Cari gunung atau nama jalur"
                                    placeholder="Cari gunung atau nama jalur..."
                                    className="min-h-11 w-full rounded-tombol border border-control bg-surface py-2.5 pl-10 pr-3.5 text-isi text-primary placeholder:text-muted focus:border-brand-600 focus:ring-2 focus:ring-brand-600"
                                />
                            </div>
                            <Button type="submit" size="sm" processing={mencari}>
                                Cari
                            </Button>
                        </form>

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
                                                : 'border-control bg-surface text-secondary hover:bg-surface-sunken hover:text-primary',
                                            fokusTerlihat,
                                            umpanTekan,
                                        )}
                                    >
                                        {item.label}
                                    </button>
                                );
                            })}
                        </div>

                        {auth.user ? (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-kartu border border-brand-200 bg-brand-50 p-4">
                                <div className="min-w-0">
                                    <p className="text-kecil font-bold text-brand-900">Buka penilaian kecocokan &amp; status balai</p>
                                    <p className="text-meta text-secondary">Lihat label Route Fit pribadi, cuaca BMKG, dan status akses terkini.</p>
                                </div>
                                <Button size="sm" href={trailsIndex.url()}>
                                    Buka Jelajah Akun
                                </Button>
                            </div>
                        ) : (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-kartu border border-brand-200 bg-brand-50 p-4">
                                <div className="min-w-0">
                                    <p className="text-kecil font-bold text-brand-900">
                                        {saringan.kecocokanDiminta
                                            ? `Saringan Route Fit "${saringan.kecocokanDiminta}" butuh akun`
                                            : 'Masuk untuk kecocokan & status balai'}
                                    </p>
                                    <p className="text-meta text-secondary">
                                        Halaman publik hanya menampilkan karakter tetap jalur. Masuk untuk Route Fit dan data terkini.
                                    </p>
                                </div>
                                <Button size="sm" href={login.url()}>
                                    Masuk
                                </Button>
                            </div>
                        )}

                        {jalur.length === 0 ? (
                            <div className="rounded-kartu border border-subtle bg-surface p-6 text-center">
                                <p className="text-subjudul text-primary">Belum ada jalur yang cocok dengan kata kunci itu</p>
                                <p className="mt-1 text-kecil text-secondary">Coba ubah kata pencarian atau tampilkan semua gaya pendakian.</p>
                                <div className="mt-4">
                                    <Button variant="secondary" size="sm" onClick={() => terapkanSaringan('', '')}>
                                        Reset saringan
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <ul className="space-y-3">
                                {jalur.map((item) => {
                                    const dipilih = pratinjauAktif?.id === item.id;
                                    const metrik = [item.jarakKm, item.tanjakanM ? `↑${item.tanjakanM}` : null, item.durasi].filter(Boolean);

                                    return (
                                        <li key={item.id}>
                                            <article
                                                className={kelas(
                                                    'rounded-kartu border bg-surface p-3.5 transition-colors',
                                                    dipilih ? 'border-brand-700 bg-brand-50/40' : 'border-subtle hover:border-control',
                                                )}
                                            >
                                                <div className="flex gap-3.5">
                                                    <div className="w-24 shrink-0 sm:w-28">
                                                        <VisualGunung rasio="ringkas" judul={item.nama} subjudul={item.gunung} profil={item.profilElevasi} />
                                                    </div>
                                                    <div className="min-w-0 flex-1">
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <p className="text-label font-semibold text-secondary">
                                                                {item.gunung}
                                                                {item.mdpl ? ` · ${item.mdpl}` : ''}
                                                            </p>
                                                            <span className="rounded-full bg-surface-sunken px-2.5 py-0.5 text-label font-bold text-secondary">
                                                                {item.gaya}
                                                            </span>
                                                        </div>
                                                        <h2 className="mt-0.5 text-subjudul font-bold text-primary">
                                                            <Link href={item.url} className={kelas('hover:underline', fokusTerlihat)}>
                                                                {item.nama}
                                                            </Link>
                                                        </h2>
                                                        <p className="text-label text-muted">
                                                            {item.provinsi}
                                                            {item.jumlahPos > 0 ? ` · ${item.jumlahPos} pos` : ''}
                                                        </p>
                                                        {metrik.length > 0 ? (
                                                            <p data-angka="" className="mt-2 text-meta font-semibold text-secondary">
                                                                {metrik.join(' · ')}
                                                            </p>
                                                        ) : null}
                                                        <div className="mt-2.5 flex flex-wrap gap-2">
                                                            <Link
                                                                href={item.url}
                                                                className={kelas(
                                                                    'inline-flex min-h-11 items-center rounded-control border border-control bg-surface px-3 text-meta font-bold text-brand-ink hover:bg-surface-sunken',
                                                                    fokusTerlihat,
                                                                )}
                                                            >
                                                                Lihat pratinjau
                                                            </Link>
                                                            <button
                                                                type="button"
                                                                onClick={() => fokusJalurDiPeta(item.id)}
                                                                className={kelas(
                                                                    'inline-flex min-h-11 items-center rounded-control px-3 text-meta font-semibold text-secondary hover:bg-surface-sunken hover:text-primary',
                                                                    fokusTerlihat,
                                                                )}
                                                            >
                                                                Fokus di peta
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </article>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>

                    {/* Kolom kanan: peta interaktif lengket dengan pengalih Satelit | Topografi */}
                    <section
                        aria-label="Peta interaktif jalur publik"
                        className={kelas('lg:sticky lg:top-22 lg:col-span-7 lg:h-[calc(100dvh-7.5rem)]', tampilanPonsel === 'daftar' && 'hidden lg:flex lg:flex-col')}
                    >
                        <div className="flex h-[68dvh] flex-col gap-2 lg:h-full">
                            <WadahPeta
                                wadahRef={wadahPeta}
                                label="Peta jelajah jalur publik"
                                gagal={gagal}
                                lapisan={lapisan}
                                ukuran="min-h-0 flex-1"
                                cadangan="Daftar jalur tetap dapat dibuka di sebelah kiri."
                            >
                                {!gagal ? (
                                    <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-wrap items-center gap-2">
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
                                                            'min-h-11 rounded-full px-3.5 text-meta font-semibold transition-colors',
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
                                        {petaSebaran.length === 0 ? (
                                            <span className="rounded-control bg-surface/95 px-3 py-2 text-meta text-secondary shadow-overlay">
                                                Garis rute sedang dilengkapi kurator.
                                            </span>
                                        ) : null}
                                    </div>
                                ) : null}

                                {pratinjauAktif ? (
                                    <div className="absolute inset-x-3 bottom-3 z-10 rounded-kartu border border-subtle bg-surface/95 p-4 shadow-overlay sm:right-auto sm:w-88">
                                        <p className="text-label font-bold text-brand-ink">
                                            {pratinjauAktif.gunung}
                                            {pratinjauAktif.mdpl ? ` · ${pratinjauAktif.mdpl}` : ''}
                                        </p>
                                        <p className="mt-0.5 text-subjudul font-bold text-primary">{pratinjauAktif.nama}</p>
                                        <p data-angka="" className="mt-1 text-meta text-secondary">
                                            {[pratinjauAktif.jarakKm, pratinjauAktif.tanjakanM ? `↑${pratinjauAktif.tanjakanM}` : null, pratinjauAktif.durasi]
                                                .filter(Boolean)
                                                .join(' · ') || pratinjauAktif.provinsi}
                                        </p>
                                        <div className="mt-3 flex flex-wrap gap-2">
                                            <Button size="sm" href={pratinjauAktif.url}>
                                                Lihat pratinjau
                                            </Button>
                                            <Button size="sm" variant="secondary" href={pratinjauAktif.urlMasukDetail}>
                                                Cek kecocokan
                                            </Button>
                                        </div>
                                    </div>
                                ) : null}
                            </WadahPeta>
                        </div>
                    </section>
                </div>
            </div>
        </PublicLayout>
    );
}

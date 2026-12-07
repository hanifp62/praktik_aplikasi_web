import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { LapisanPeta } from '@/components/peta/usePetaDasar';
import { KartuJalur } from '@/components/trails/jelajah/KartuJalur';
import { KotakCari } from '@/components/trails/jelajah/KotakCari';
import { drafDari, kueriDari, type AtributJalur, type DrafSaringan, type FilterJelajah } from '@/components/trails/jelajah/saringan';
import type { OpsiSaringan } from '@/components/trails/jelajah/SaringanJelajah';
import type { Tafsiran } from '@/components/trails/jelajah/TafsiranKalimat';
import { PetaJelajah } from '@/components/trails/PetaJelajah';
import type { FiturPeta, JalurMenunggu, KartuJalur as DataKartu, TautanHalaman } from '@/components/trails/types';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { KontrolSegmen } from '@/components/ui/KontrolSegmen';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { AppLayout } from '@/layouts/AppLayout';
import { kelas } from '@/lib/kelas';
import { index as trailsIndex } from '@/routes/trails';
import type { PropsBersama } from '@/types';

interface Props extends PropsBersama {
    filter: FilterJelajah;
    tafsiran: Tafsiran;
    trails: { data: DataKartu[]; total: number; links: TautanHalaman[] };
    ringkasan: {
        jumlah: number;
        tersembunyi: Array<{ kunci: string; label: string; jumlah: number }>;
        terpotong: number | null;
        urutan: 'kecocokan' | 'nama';
    };
    saringan: OpsiSaringan;
    atribut: AtributJalur[];
    dinilai: boolean;
    dasarPenilaian: string | null;
    jumlahTerbit: number;
    menunggu: JalurMenunggu[];
    petaSebaran: FiturPeta[];
    kataBelumDinilai: string;
    pengumuman: string;
}

const pilihanTampilan = [
    { nilai: 'daftar' as const, label: 'Daftar', ikon: 'list' as const },
    { nilai: 'peta' as const, label: 'Peta', ikon: 'map-trifold' as const },
];

/**
 * Jelajah & peta terautentikasi persis prototipe Figma (W2-02, W3-02, W6-04):
 * split-view 2 kolom bersih: kolom kiri (pencarian pil + 4 chip Semua / Cocok / Tektok / Camping
 * + kartu foto horizontal ringkas) dan kolom kanan (peta Satelit | Topografi MapLibre penuh
 * dengan pin gunung Route Fit + kartu pratinjau melayang di dasar peta).
 */
export default function Index() {
    const { url, props } = usePage<Props>();
    const { filter, tafsiran, trails, saringan, dinilai, jumlahTerbit, petaSebaran, kataBelumDinilai, pengumuman } = props;
    const lapisanQuery = new URLSearchParams(url.split('?')[1] ?? '').get('lapisan');
    const lapisanAwal: LapisanPeta = lapisanQuery === 'topografi' ? 'topografi' : 'satelit';
    const tafsiranTeknis = tafsiran.chip.some((c) => c.kunci === 'teknis');

    const [cari, setCari] = useState(filter.search);
    const [tampilan, setTampilan] = useState<'daftar' | 'peta'>('daftar');
    const [sorot, setSorot] = useState<number | null>(trails.data[0]?.id ?? null);
    const [draf, setDraf] = useState<DrafSaringan>(() => drafDari(filter, saringan.teknisRendah.aktif));
    const [memuat, setMemuat] = useState(false);
    const pertama = useRef(true);

    const kunjungi = (kueri: Record<string, string | number>) =>
        router.get(trailsIndex.url({ query: kueri }), {}, { preserveState: true, preserveScroll: true, replace: true });

    const terapkan = (d: DrafSaringan) => {
        setDraf(d);
        kunjungi(kueriDari(filter, d, tafsiranTeknis, false));
    };

    useEffect(() => setDraf(drafDari(filter, saringan.teknisRendah.aktif)), [filter, saringan.teknisRendah.aktif]);

    useEffect(() => {
        setSorot((sekarang) => (trails.data.some((t) => t.id === sekarang) ? sekarang : (trails.data[0]?.id ?? null)));
    }, [trails.data]);

    useEffect(() => {
        const mulai = router.on('start', (event) => {
            if (event.detail.visit.method === 'get' && !event.detail.visit.async) {
                setMemuat(true);
            }
        });
        const selesai = router.on('finish', () => setMemuat(false));
        return () => {
            mulai();
            selesai();
        };
    }, []);

    useEffect(() => {
        if (pertama.current) {
            pertama.current = false;
            return;
        }
        const t = setTimeout(() => kunjungi(kueriDari({ ...filter, search: cari, abaikan: [] }, drafDari(filter, filter.teknisRendah), false)), 350);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cari]);

    const semuaAktif = filter.kecocokan === null && filter.jenis === null;
    const cocokAktif = filter.kecocokan?.length === 1 && filter.kecocokan[0] === 'COCOK';
    const tektokAktif = filter.jenis?.length === 1 && filter.jenis[0] === 'TEKTOK';
    const campingAktif = filter.jenis?.length === 1 && filter.jenis[0] === 'CAMPING';

    const tombolCepat = [
        { label: 'Semua', ikon: false, aktif: semuaAktif, aksi: () => terapkan({ ...draf, kecocokan: null, jenis: null }) },
        ...(dinilai
            ? [{ label: 'Cocok', ikon: true, aktif: cocokAktif, aksi: () => terapkan({ ...draf, kecocokan: cocokAktif ? null : ['COCOK'] }) }]
            : []),
        { label: 'Tektok', ikon: false, aktif: tektokAktif, aksi: () => terapkan({ ...draf, jenis: tektokAktif ? null : ['TEKTOK'] }) },
        { label: 'Camping', ikon: false, aktif: campingAktif, aksi: () => terapkan({ ...draf, jenis: campingAktif ? null : ['CAMPING'] }) },
    ];

    const lihatDiDaftar = (id: number) => {
        setTampilan('daftar');
        setSorot(id);
        requestAnimationFrame(() => document.getElementById(`jalur-${id}`)?.scrollIntoView({ block: 'center' }));
    };

    const adaPeta = petaSebaran.length > 0;

    return (
        <div className="py-5">
            <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
                <h1 className="sr-only">Jelajah &amp; peta jalur gunung Indonesia</h1>

                <div className="mb-3 flex items-center justify-between gap-3 lg:hidden">
                    <p className="text-judul-kartu font-extrabold text-primary">Jelajah &amp; peta</p>
                    {adaPeta ? (
                        <KontrolSegmen nama="tampilan-jelajah" label="Tampilan hasil" pilihan={pilihanTampilan} nilai={tampilan} onUbah={setTampilan} className="w-48" />
                    ) : null}
                </div>

                <p className="mb-3 text-label text-muted">
                    Status resmi menjelaskan ketentuan pengelola, bukan jaminan keselamatan.
                </p>

                <div className="grid gap-5 lg:grid-cols-[26rem_minmax(0,1fr)] xl:grid-cols-[27.5rem_minmax(0,1fr)]">
                    {/* Kolom kiri: Pencarian bulat, 4 pil cepat, dan kartu foto jalur */}
                    <section aria-label="Daftar jalur" className={kelas('min-w-0 space-y-3.5', tampilan === 'peta' && 'hidden lg:block')}>
                        <KotakCari nilai={cari} onUbah={setCari} />

                        <div role="group" aria-label="Saringan cepat jalur" className="flex flex-wrap items-center gap-2">
                            {tombolCepat.map((item) => (
                                <button
                                    key={item.label}
                                    type="button"
                                    aria-pressed={item.aktif}
                                    onClick={item.aksi}
                                    className={kelas(
                                        'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-meta font-semibold transition-colors',
                                        item.aktif
                                            ? 'border-brand-700 bg-brand-700 text-on-brand'
                                            : 'border-subtle bg-surface text-secondary hover:border-control hover:text-primary',
                                        fokusTerlihat,
                                        umpanTekan,
                                    )}
                                >
                                    {item.ikon ? <Icon name="check" size={16} /> : null}
                                    <span>{item.label}</span>
                                </button>
                            ))}
                        </div>

                        {jumlahTerbit === 0 ? (
                            <EmptyState
                                jenis="menunggu"
                                title="Belum ada jalur yang terbit"
                                menunggu="Menunggu kurator Memount menerbitkan jalur yang datanya lengkap"
                                description="Jalur tampil di sini setelah datanya lengkap."
                            />
                        ) : trails.data.length === 0 ? (
                            <EmptyState
                                jenis="tersaring"
                                title="Tidak ada jalur dengan saringan ini"
                                description="Coba ubah kata pencarian atau pilih Semua."
                            >
                                <Button variant="secondary" size="sm" onClick={() => kunjungi({})} className="rounded-full!">
                                    Hapus semua saringan
                                </Button>
                            </EmptyState>
                        ) : memuat ? (
                            <div aria-busy="true" className="space-y-3">
                                {[0, 1, 2, 3].map((i) => (
                                    <Skeleton key={i} rows={3} className="rounded-utama border border-subtle bg-surface p-4" />
                                ))}
                            </div>
                        ) : (
                            <ul className="space-y-3">
                                {trails.data.map((t) => (
                                    <li key={t.id} onMouseEnter={() => setSorot(t.id)} onFocusCapture={() => setSorot(t.id)}>
                                        <KartuJalur jalur={t} kataBelumDinilai={kataBelumDinilai} disorot={sorot === t.id} onPilih={setSorot} />
                                    </li>
                                ))}
                            </ul>
                        )}

                        <Pagination links={trails.links} />
                    </section>

                    {/* Kolom kanan: Peta MapLibre Satelit | Topografi penuh lengket */}
                    <section
                        aria-label="Peta jalur"
                        className={kelas(
                            tampilan === 'daftar' ? 'hidden lg:block' : 'block',
                            'lg:sticky lg:top-[calc(var(--kepala-atas)+var(--pesan-jaringan,0px)+1rem)] lg:self-start',
                        )}
                    >
                        {adaPeta ? (
                            <PetaJelajah
                                fitur={petaSebaran}
                                baris={trails.data}
                                sorot={sorot}
                                onPilihJalur={setSorot}
                                onLihatDiDaftar={lihatDiDaftar}
                                kataBelumDinilai={kataBelumDinilai}
                                lapisanAwal={lapisanAwal}
                                className="h-[68dvh] min-h-96 lg:h-[calc(100dvh-var(--kepala-atas)-2.25rem)]"
                            />
                        ) : (
                            <EmptyState
                                jenis="menunggu"
                                title="Peta belum tersedia"
                                menunggu="Menunggu kurator Memount menggambar garis rute jalur di hasil ini"
                                description="Hanya jalur yang garis rutenya sudah terbit yang digambar di peta."
                            />
                        )}
                    </section>
                </div>

                <p role="status" className="sr-only">
                    {pengumuman}
                </p>
            </div>
        </div>
    );
}

Index.layout = (page: ReactNode) => <AppLayout>{page}</AppLayout>;

import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import type { LapisanPeta } from '@/components/peta/usePetaDasar';
import { KartuBelumDinilai } from '@/components/trails/jelajah/KartuBelumDinilai';
import { KartuJalur } from '@/components/trails/jelajah/KartuJalur';
import { KotakCari } from '@/components/trails/jelajah/KotakCari';
import { jumlahTersembunyi as hitungTersembunyi, kalimatRingkasan, saringanPenyembunyi, type SaringanTersembunyi } from '@/components/trails/jelajah/ringkasan';
import { drafDari, drafKosong, hitungLolos, kueriDari, STATUS_BAWAAN, type AtributJalur, type DrafSaringan, type FilterJelajah } from '@/components/trails/jelajah/saringan';
import { SaringanJelajah, type OpsiSaringan } from '@/components/trails/jelajah/SaringanJelajah';
import { TafsiranKalimat, type Tafsiran } from '@/components/trails/jelajah/TafsiranKalimat';
import { PetaJelajah } from '@/components/trails/PetaJelajah';
import type { FiturPeta, JalurMenunggu, KartuJalur as DataKartu, TautanHalaman } from '@/components/trails/types';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { KontrolSegmen } from '@/components/ui/KontrolSegmen';
import { LembarBawah } from '@/components/ui/Lembar';
import { PageHeader } from '@/components/ui/PageHeader';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { AppLayout } from '@/layouts/AppLayout';
import { useKerangka } from '@/layouts/Kerangka';
import { TautanSimpanan } from '@/layouts/TautanSimpanan';
import { kelas } from '@/lib/kelas';
import { MULAI_XL } from '@/lib/layar';
import { onboarding } from '@/routes';
import { index as trailsIndex } from '@/routes/trails';
import type { PropsBersama } from '@/types';

interface Props extends PropsBersama {
    filter: FilterJelajah;
    tafsiran: Tafsiran;
    trails: { data: DataKartu[]; total: number; links: TautanHalaman[] };
    ringkasan: {
        jumlah: number;
        tersembunyi: SaringanTersembunyi[];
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

const ID_RINGKASAN = 'ringkasan-jelajah';

function useCocokMedia(kueri: string): boolean {
    const [cocok, setCocok] = useState(() => typeof window !== 'undefined' && window.matchMedia(kueri).matches);

    useEffect(() => {
        const media = window.matchMedia(kueri);
        const ubah = () => setCocok(media.matches);
        ubah();
        media.addEventListener('change', ubah);

        return () => media.removeEventListener('change', ubah);
    }, [kueri]);

    return cocok;
}

function jumlahSaringan(filter: FilterJelajah, teknisAktif: boolean): number {
    return [
        filter.kecocokan !== null,
        filter.jenis !== null,
        teknisAktif,
        [...filter.status].sort().join(',') !== [...STATUS_BAWAAN].sort().join(','),
        filter.naikDari !== null || filter.naikSampai !== null,
    ].filter(Boolean).length;
}

/**
 * Jelajah terautentikasi sesuai prototipe Figma (W2-02, W3-02, W5-05..06):
 * tata letak split 2 kolom lapang (kolom daftar + filter cepat + saringan lanjutan
 * yang dapat dibuka di kiri, peta Satelit/Topografi penuh lengket di kanan).
 * Mengikuti R-007 dan keputusan F2: hanya jalur bergeometri yang digambar di PetaJelajah;
 * bila hasil tidak memiliki garis rute, kolom peta menampilkan status menunggu kurator.
 */
export default function Index() {
    const { url, props } = usePage<Props>();
    const { filter, tafsiran, trails, ringkasan, saringan, atribut, dinilai, dasarPenilaian, jumlahTerbit, menunggu, petaSebaran, kataBelumDinilai, pengumuman } = props;
    const lapisanQuery = new URLSearchParams(url.split('?')[1] ?? '').get('lapisan');
    const lapisanAwal: LapisanPeta = lapisanQuery === 'topografi' ? 'topografi' : 'satelit';
    const { tampilkanToast } = useKerangka();
    const tafsiranTeknis = tafsiran.chip.some((c) => c.kunci === 'teknis');
    const [cari, setCari] = useState(filter.search);
    const [tampilan, setTampilan] = useState<'daftar' | 'peta'>('daftar');
    const [sorot, setSorot] = useState<number | null>(trails.data[0]?.id ?? null);
    const [filterLanjutanTerbuka, setFilterLanjutanTerbuka] = useState(false);
    const [lembarTerbuka, setLembarTerbuka] = useState(false);
    const [draf, setDraf] = useState<DrafSaringan>(() => drafDari(filter, saringan.teknisRendah.aktif));
    const [memuat, setMemuat] = useState(false);
    const pemicuLembar = useRef<HTMLElement | null>(null);
    const pertama = useRef(true);
    const tundaNaik = useRef<ReturnType<typeof setTimeout> | null>(null);
    const adaPeta = petaSebaran.length > 0;
    const layarLebar = useCocokMedia(MULAI_XL);
    const pasangPeta = tampilan === 'peta' || layarLebar;
    const kolomPeta = trails.data.length > 0;
    const nSaringan = jumlahSaringan(filter, saringan.teknisRendah.aktif);
    const pratinjau = hitungLolos(atribut, draf, dinilai);

    const kunjungi = (kueri: Record<string, string | number>, onSuccess?: () => void) =>
        router.get(trailsIndex.url({ query: kueri }), {}, { preserveState: true, preserveScroll: true, replace: true, onSuccess });

    const terapkan = (d: DrafSaringan, semua = filter.tampilkanSemua, onSuccess?: () => void) => kunjungi(kueriDari(filter, d, tafsiranTeknis, semua), onSuccess);

    const fokusRingkasan = () => {
        const aktif = document.activeElement;

        if (aktif === null || aktif === document.body || aktif.id === 'konten') {
            document.getElementById(ID_RINGKASAN)?.focus();
        }
    };

    const ubahPanel = (d: DrafSaringan) => {
        const tanjakanBerubah = d.naikDari !== draf.naikDari || d.naikSampai !== draf.naikSampai;
        setDraf(d);

        if (tundaNaik.current !== null) {
            clearTimeout(tundaNaik.current);
            tundaNaik.current = null;
        }

        if (tanjakanBerubah) {
            tundaNaik.current = setTimeout(() => terapkan(d), 400);
        } else {
            terapkan(d);
        }
    };

    useEffect(
        () => () => {
            if (tundaNaik.current !== null) clearTimeout(tundaNaik.current);
        },
        [],
    );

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

        const t = setTimeout(() => kunjungi(kueriDari({ ...filter, search: cari, abaikan: [] }, drafDari(filter, filter.teknisRendah), false)), 400);

        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [cari]);

    const bukaLembar = (e: MouseEvent<HTMLElement>) => {
        pemicuLembar.current = e.currentTarget;
        setDraf(drafDari(filter, saringan.teknisRendah.aktif));
        setLembarTerbuka(true);
    };

    const lihatDiDaftar = (id: number) => {
        setTampilan('daftar');
        setSorot(id);
        requestAnimationFrame(() => document.getElementById(`jalur-${id}`)?.scrollIntoView({ block: 'center' }));
    };

    const olehSaringan = saringanPenyembunyi(ringkasan.tersembunyi);
    const jumlahTersembunyi = hitungTersembunyi(ringkasan.tersembunyi);
    const kalimat = kalimatRingkasan(ringkasan, filter.tampilkanSemua);

    return (
        <div className="py-5">
            <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
                <PageHeader akar title="Jelajah" aksi={<TautanSimpanan className="lg:hidden" />} />

                {/* Tata letak split 2 kolom lapang sesuai Figma W2-02 (kiri daftar & saringan, kanan peta penuh) */}
                <div className={kelas('lg:grid lg:gap-6', kolomPeta && 'lg:grid-cols-[26rem_minmax(0,1fr)] xl:grid-cols-[29rem_minmax(0,1fr)]')}>
                    <section aria-label="Daftar jalur" className="min-w-0 space-y-4">
                        <KotakCari nilai={cari} onUbah={setCari} />

                        {/* Pil saringan cepat Figma W2-02 + tombol Filter lanjutan */}
                        <div role="group" aria-label="Saringan cepat jalur" className="relative flex flex-wrap items-center gap-2">
                            {(() => {
                                const semuaAktif = filter.kecocokan === null && filter.jenis === null;
                                const cocokAktif = filter.kecocokan?.length === 1 && filter.kecocokan[0] === 'COCOK';
                                const tektokAktif = filter.jenis?.length === 1 && filter.jenis[0] === 'TEKTOK';
                                const campingAktif = filter.jenis?.length === 1 && filter.jenis[0] === 'CAMPING';

                                const tombolCepat = [
                                    {
                                        label: 'Semua',
                                        aktif: semuaAktif,
                                        aksi: () => ubahPanel({ ...draf, kecocokan: null, jenis: null }),
                                    },
                                    ...(dinilai
                                        ? [
                                              {
                                                  label: 'Cocok',
                                                  aktif: cocokAktif,
                                                  aksi: () => ubahPanel({ ...draf, kecocokan: cocokAktif ? null : ['COCOK'] }),
                                              },
                                          ]
                                        : []),
                                    {
                                        label: 'Tektok',
                                        aktif: tektokAktif,
                                        aksi: () => ubahPanel({ ...draf, jenis: tektokAktif ? null : ['TEKTOK'] }),
                                    },
                                    {
                                        label: 'Camping',
                                        aktif: campingAktif,
                                        aksi: () => ubahPanel({ ...draf, jenis: campingAktif ? null : ['CAMPING'] }),
                                    },
                                ];

                                return tombolCepat.map((item) => (
                                    <button
                                        key={item.label}
                                        type="button"
                                        aria-pressed={item.aktif}
                                        onClick={item.aksi}
                                        className={kelas(
                                            'min-h-11 rounded-full border px-4 text-meta font-semibold transition-colors',
                                            item.aktif
                                                ? 'border-brand-700 bg-brand-700 text-on-brand'
                                                : 'border-subtle bg-surface text-secondary hover:border-control hover:text-primary',
                                            fokusTerlihat,
                                            umpanTekan,
                                        )}
                                    >
                                        {item.label}
                                    </button>
                                ));
                            })()}

                            <button
                                type="button"
                                aria-expanded={filterLanjutanTerbuka}
                                onClick={() => setFilterLanjutanTerbuka((v) => !v)}
                                className={kelas(
                                    'hidden min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-meta font-semibold transition-colors lg:inline-flex',
                                    filterLanjutanTerbuka || nSaringan > 0
                                        ? 'border-brand-700 bg-brand-50 text-brand-900'
                                        : 'border-control bg-surface text-secondary hover:text-primary',
                                    fokusTerlihat,
                                    umpanTekan,
                                )}
                            >
                                <Icon name="sliders-horizontal" size={16} />
                                <span>
                                    Filter{nSaringan > 0 ? <span data-angka=""> ({nSaringan})</span> : null}
                                </span>
                            </button>
                        </div>

                        <div className="lg:hidden">
                            <TafsiranKalimat awalanId="ponsel" tafsiran={tafsiran} tampilkanToast={tampilkanToast} onAbaikan={(abaikan, onSuccess) => kunjungi(kueriDari({ ...filter, abaikan }, drafDari(filter, filter.teknisRendah), false), onSuccess)} />
                        </div>

                        {/* Saringan lanjutan desktop dapat dibuka tanpa menyempitkan peta */}
                        <aside aria-label="Saringan jalur" className={kelas('hidden', filterLanjutanTerbuka && 'lg:block', adaPeta && tampilan === 'peta' && 'lg:row-span-2 xl:row-span-1')}>
                            <div className="space-y-4 rounded-utama border border-subtle bg-surface p-5 lg:max-h-[calc(100dvh-var(--kepala-atas)-var(--pesan-jaringan,0px)-var(--nav-bawah,0px)-2rem)] lg:overflow-y-auto">
                                <TafsiranKalimat awalanId="panel" tafsiran={tafsiran} tampilkanToast={tampilkanToast} onAbaikan={(abaikan, onSuccess) => kunjungi(kueriDari({ ...filter, abaikan }, drafDari(filter, filter.teknisRendah), false), onSuccess)} />
                                <SaringanJelajah opsi={saringan} draf={draf} onUbah={ubahPanel} />
                            </div>
                        </aside>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                            <Button variant="secondary" size="sm" className="lg:hidden" onClick={bukaLembar}>
                                <Icon name="sliders-horizontal" size={20} />
                                <span>
                                    Saring{nSaringan > 0 ? <span data-angka=""> ({nSaringan})</span> : null}
                                </span>
                            </Button>
                            <p
                                id={ID_RINGKASAN}
                                tabIndex={-1}
                                aria-live="polite"
                                className={kelas('order-last min-w-0 basis-full rounded-kecil text-meta text-secondary sm:order-0 sm:flex-1 sm:basis-auto', fokusTerlihat)}
                            >
                                <span data-angka="" className="font-bold text-primary">
                                    {kalimat.angka}
                                </span>
                                {kalimat.sisa}
                            </p>
                            {adaPeta ? (
                                <KontrolSegmen nama="tampilan-jelajah" label="Tampilan hasil" pilihan={pilihanTampilan} nilai={tampilan} onUbah={setTampilan} className="ml-auto w-56 xl:hidden" />
                            ) : null}
                        </div>

                        {dinilai ? (
                            <p className="text-label text-muted">
                                Label menunjukkan kecocokan dasar dengan profil Anda{dasarPenilaian ? ` (${dasarPenilaian})` : ''}.{' '}
                                {trails.data.length > 0 ? (
                                    <span className={kelas(adaPeta && tampilan === 'peta' && 'hidden xl:inline')}>Profil elevasi memakai skala yang sama di semua kartu.</span>
                                ) : null}
                            </p>
                        ) : (
                            <div className={kelas('rounded-utama border border-subtle bg-surface p-4', adaPeta && tampilan === 'peta' && 'hidden xl:block')}>
                                <p className="text-kecil font-bold text-primary">Jalur di sini belum dinilai untuk Anda</p>
                                <p className="mt-1 text-kecil text-secondary">Isi pengalaman pendakian Anda, lalu setiap jalur menyebut cocok atau tidaknya beserta alasannya.</p>
                                <Button href={onboarding.url()} size="sm" className="mt-3 rounded-full!">
                                    Isi profil pendaki
                                </Button>
                            </div>
                        )}
                        {trails.data.length > 0 ? <p className="text-meta text-secondary">Status resmi menjelaskan ketentuan pengelola, bukan jaminan keselamatan.</p> : null}
                        {!adaPeta && kolomPeta ? (
                            <p className="text-label text-muted xl:hidden">Peta belum tersedia. Menunggu kurator Memount menggambar garis rute jalur di hasil ini.</p>
                        ) : null}

                        <div className={kelas('space-y-4', adaPeta && tampilan === 'peta' && 'hidden xl:block')}>
                            {ringkasan.terpotong !== null ? (
                                <Alert variant="info">Menampilkan {ringkasan.terpotong} jalur pertama menurut nama. Persempit dengan kalimat atau wilayah untuk melihat sisanya.</Alert>
                            ) : null}

                            {jumlahTerbit === 0 ? (
                                <EmptyState
                                    jenis="menunggu"
                                    title="Belum ada jalur yang terbit"
                                    menunggu="Menunggu kurator Memount menerbitkan jalur yang datanya lengkap"
                                    description="Jalur tampil di sini setelah datanya lengkap: sumber, jarak, tanjakan, durasi, pos, status resmi, dan garis rute di peta."
                                />
                            ) : trails.data.length === 0 ? (
                                <EmptyState
                                    jenis="tersaring"
                                    title="Tidak ada jalur dengan saringan ini"
                                    description={jumlahTersembunyi > 0 ? `${jumlahTersembunyi} jalur disembunyikan ${olehSaringan}. Lepas salah satu saringan, atau tampilkan juga jalur yang disembunyikan.` : 'Coba kalimat atau kata kunci lain.'}
                                >
                                    {jumlahTersembunyi > 0 ? (
                                        <Button variant="secondary" size="sm" onClick={() => terapkan(draf, true, fokusRingkasan)}>
                                            Tampilkan juga
                                        </Button>
                                    ) : null}
                                    <Button variant="secondary" size="sm" onClick={() => kunjungi({}, fokusRingkasan)}>
                                        Hapus semua saringan
                                    </Button>
                                </EmptyState>
                            ) : memuat ? (
                                <div aria-busy="true" className="space-y-3">
                                    {[0, 1, 2].map((i) => (
                                        <Skeleton key={i} rows={4} className="rounded-utama border border-subtle bg-surface p-5" />
                                    ))}
                                </div>
                            ) : (
                                <ul className="space-y-3">
                                    {trails.data.map((t) => (
                                        <li key={t.id} onMouseEnter={() => setSorot(t.id)} onFocusCapture={() => setSorot(t.id)}>
                                            <KartuJalur jalur={t} kataBelumDinilai={kataBelumDinilai} disorot={sorot === t.id} tampilkanToast={tampilkanToast} />
                                        </li>
                                    ))}
                                </ul>
                            )}

                            {jumlahTersembunyi > 0 && trails.data.length > 0 ? (
                                <div className="flex flex-wrap items-center gap-2 rounded-kartu bg-surface-sunken p-4">
                                    <p className="min-w-0 flex-1 text-kecil text-secondary">
                                        <span data-angka="">{jumlahTersembunyi}</span> jalur{' '}
                                        {filter.tampilkanSemua ? 'tampil karena Anda memilih Tampilkan juga, meski tidak lolos' : 'disembunyikan'} {olehSaringan}.
                                    </p>
                                    <Button variant="secondary" size="sm" onClick={() => terapkan(draf, !filter.tampilkanSemua)}>
                                        {filter.tampilkanSemua ? 'Sembunyikan lagi' : 'Tampilkan juga'}
                                    </Button>
                                </div>
                            ) : null}

                            <Pagination links={trails.links} />

                            {menunggu.length > 0 ? (
                                <section aria-labelledby="judul-menunggu" className="space-y-3 pt-2">
                                    <h2 id="judul-menunggu" className="text-bagian text-primary">
                                        Belum bisa dinilai
                                    </h2>
                                    <p className="text-kecil text-secondary">Jalur berikut sudah dikenali sistem, tetapi datanya belum lengkap. Tidak dihitung dan tidak direkomendasikan.</p>
                                    <KartuBelumDinilai daftar={menunggu} />
                                </section>
                            ) : null}
                        </div>
                    </section>

                    {/* Kolom kanan (Figma W2-02): peta penuh lengket Satelit | Topografi */}
                    {adaPeta ? (
                        <section
                            aria-label="Peta jalur"
                            className={kelas(
                                tampilan === 'daftar' ? 'hidden xl:block' : 'block',
                                'mt-4 lg:col-start-2 lg:sticky lg:top-[calc(var(--kepala-atas)+var(--pesan-jaringan,0px)+1rem)] lg:mt-0 lg:self-start xl:col-start-auto',
                            )}
                        >
                            {pasangPeta ? (
                                <PetaJelajah
                                    fitur={petaSebaran}
                                    baris={trails.data}
                                    sorot={sorot}
                                    onLihatDiDaftar={lihatDiDaftar}
                                    kataBelumDinilai={kataBelumDinilai}
                                    lapisanAwal={lapisanAwal}
                                    className="h-[calc(100dvh-var(--nav-bawah,0px)-var(--pesan-jaringan,0px)-18rem)] min-h-80 xl:h-[calc(100dvh-var(--kepala-atas)-var(--pesan-jaringan,0px)-var(--nav-bawah,0px)-6rem)]"
                                />
                            ) : null}
                        </section>
                    ) : kolomPeta ? (
                        <section aria-label="Peta jalur" className="hidden xl:sticky xl:top-[calc(var(--kepala-atas)+var(--pesan-jaringan,0px)+1rem)] xl:block xl:self-start">
                            <EmptyState
                                jenis="menunggu"
                                title="Peta belum tersedia"
                                menunggu="Menunggu kurator Memount menggambar garis rute jalur di hasil ini"
                                description="Hanya jalur yang garis rutenya sudah terbit yang digambar di peta."
                            />
                        </section>
                    ) : null}
                </div>
            </div>

            <LembarBawah
                terbuka={lembarTerbuka}
                onTutup={() => {
                    setLembarTerbuka(false);
                    setDraf(drafDari(filter, saringan.teknisRendah.aktif));
                }}
                judul="Saring jalur"
                pemicu={pemicuLembar}
                aksi={
                    <>
                        <Button variant="ghost" onClick={() => setDraf(drafKosong)}>
                            Hapus semua
                        </Button>
                        <Button
                            disabled={pratinjau === 0}
                            onClick={() => {
                                terapkan(draf);
                                setLembarTerbuka(false);
                            }}
                        >
                            <span>
                                Tampilkan <span data-angka="">{pratinjau}</span> jalur
                            </span>
                        </Button>
                    </>
                }
            >
                <p aria-live="polite" className="sr-only">
                    {pratinjau} jalur cocok dengan saringan ini.
                </p>
                <SaringanJelajah opsi={saringan} draf={draf} onUbah={setDraf} />
            </LembarBawah>

            <p role="status" className="sr-only">
                {pengumuman}
            </p>
        </div>
    );
}

Index.layout = (page: ReactNode) => <AppLayout>{page}</AppLayout>;

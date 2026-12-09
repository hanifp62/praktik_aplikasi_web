import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { LapisanPeta } from '@/components/peta/usePetaDasar';
import { KartuJalur } from '@/components/trails/jelajah/KartuJalur';
import { KotakCari } from '@/components/trails/jelajah/KotakCari';
import { drafDari, kueriDari, type AtributJalur, type DrafSaringan, type FilterJelajah } from '@/components/trails/jelajah/saringan';
import type { OpsiSaringan } from '@/components/trails/jelajah/SaringanJelajah';
import type { Tafsiran } from '@/components/trails/jelajah/TafsiranKalimat';
import { LabelKecocokan } from '@/components/trails/LabelKecocokan';
import { PetaJelajah } from '@/components/trails/PetaJelajah';
import type { FiturPeta, JalurMenunggu, KartuJalur as DataKartu, TautanHalaman } from '@/components/trails/types';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { KontrolSegmen } from '@/components/ui/KontrolSegmen';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { fokusTerlihat, tombolTautan, umpanTekan } from '@/components/ui/gaya';
import { AppLayout } from '@/layouts/AppLayout';
import { kelas } from '@/lib/kelas';
import { profile } from '@/routes';
import { compare as trailsCompare, index as trailsIndex } from '@/routes/trails';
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
    daftarWilayah?: string[];
    preferensiWilayah?: string | null;
    preferensiKawasan?: Array<{ nilai: string; label: string }>;
    preferensiGaya?: string | null;
    targetGunung?: { id: number; nama: string; provinsi: string } | null;
    pengumuman: string;
}

const pilihanTampilan = [
    { nilai: 'daftar' as const, label: 'Daftar', ikon: 'list' as const },
    { nilai: 'peta' as const, label: 'Peta', ikon: 'map-trifold' as const },
];

/**
 * Jelajah & peta terautentikasi:
 * split-view 2 kolom seragam dengan jelajah publik: kolom kiri (pencarian, pil Semua / Cocok /
 * Tektok / Camping, pemilih wilayah yang bisa diganti kapan saja, serta kartu jalur dengan 2
 * tombol aksi) dan kolom kanan (peta Satelit | Topografi MapLibre penuh dengan pin gunung
 * Route Fit serta panel pratinjau jalur interaktif di dasar peta).
 */
export default function Index() {
    const { url, props } = usePage<Props>();
    const {
        filter,
        tafsiran,
        trails,
        ringkasan,
        saringan,
        dinilai,
        jumlahTerbit,
        petaSebaran,
        kataBelumDinilai,
        daftarWilayah = [],
        preferensiWilayah = null,
        preferensiKawasan = [],
        preferensiGaya = null,
        targetGunung = null,
        pengumuman,
    } = props;
    const lapisanQuery = new URLSearchParams(url.split('?')[1] ?? '').get('lapisan');
    const lapisanAwal: LapisanPeta = lapisanQuery === 'topografi' ? 'topografi' : 'satelit';
    const tafsiranTeknis = tafsiran.chip.some((c) => c.kunci === 'teknis');

    const [cari, setCari] = useState(filter.search);
    const [tampilan, setTampilan] = useState<'daftar' | 'peta'>('daftar');
    const [sorot, setSorot] = useState<number | null>(trails.data[0]?.id ?? null);
    const [draf, setDraf] = useState<DrafSaringan>(() => drafDari(filter, saringan.teknisRendah.aktif));
    const [memuat, setMemuat] = useState(false);
    const [bandingPilihan, setBandingPilihan] = useState<Array<{ id: number; name: string }>>([]);
    const pertama = useRef(true);

    const toggleBanding = (jalur: DataKartu) => {
        setBandingPilihan((sekarang) => {
            if (sekarang.some((item) => item.id === jalur.id)) {
                return sekarang.filter((item) => item.id !== jalur.id);
            }
            if (sekarang.length >= 3) {
                return sekarang;
            }
            return [...sekarang, { id: jalur.id, name: jalur.name }];
        });
    };

    const kunjungi = (kueri: Record<string, string | number>) =>
        router.get(trailsIndex.url({ query: kueri }), {}, { preserveState: true, preserveScroll: true, replace: true });

    const terapkan = (d: DrafSaringan, wilayahBaru?: string) => {
        setDraf(d);
        const filterAktif = wilayahBaru === undefined ? filter : { ...filter, region: wilayahBaru };
        kunjungi(kueriDari(filterAktif, d, tafsiranTeknis, false));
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

    const jumlahCocok = saringan.kecocokan?.find((k) => k.nilai === 'COCOK')?.jumlah ?? null;
    const jumlahTektok = saringan.jenis.find((j) => j.nilai === 'TEKTOK')?.jumlah ?? null;
    const jumlahCamping = saringan.jenis.find((j) => j.nilai === 'CAMPING')?.jumlah ?? null;

    const tombolCepat = [
        { label: 'Semua', jumlah: null, ikon: false, aktif: semuaAktif, aksi: () => terapkan({ ...draf, kecocokan: null, jenis: null }) },
        ...(dinilai
            ? [
                  {
                      label: 'Cocok',
                      jumlah: jumlahCocok,
                      ikon: true,
                      aktif: cocokAktif,
                      aksi: () => terapkan({ ...draf, kecocokan: cocokAktif ? null : ['COCOK'] }),
                  },
              ]
            : []),
        {
            label: 'Tektok',
            jumlah: jumlahTektok,
            ikon: false,
            aktif: tektokAktif,
            aksi: () => terapkan({ ...draf, jenis: tektokAktif ? null : ['TEKTOK'] }),
        },
        {
            label: 'Camping',
            jumlah: jumlahCamping,
            ikon: false,
            aktif: campingAktif,
            aksi: () => terapkan({ ...draf, jenis: campingAktif ? null : ['CAMPING'] }),
        },
    ];

    const lihatDiDaftar = (id: number) => {
        setTampilan('daftar');
        setSorot(id);
        requestAnimationFrame(() => document.getElementById(`jalur-${id}`)?.scrollIntoView({ block: 'center' }));
    };

    const adaPeta = petaSebaran.length > 0;
    const pratinjauTerpilih = trails.data.find((t) => t.id === sorot) ?? trails.data[0] ?? null;

    return (
        <div className="py-5">
            <div className="mx-auto max-w-[1440px] px-4 sm:px-6">
                <h1 className="sr-only">Jelajah &amp; peta jalur gunung Indonesia</h1>

                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 lg:hidden">
                    <p className="text-judul-kartu font-extrabold text-primary">Jelajah &amp; peta</p>
                    {adaPeta ? (
                        <KontrolSegmen
                            nama="tampilan-jelajah"
                            label="Tampilan hasil"
                            pilihan={pilihanTampilan}
                            nilai={tampilan}
                            onUbah={setTampilan}
                            className="w-auto min-w-56 shrink-0"
                        />
                    ) : null}
                </div>

                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-label text-muted">
                        Status resmi menjelaskan ketentuan pengelola, bukan jaminan keselamatan.
                    </p>
                    <p className="text-label text-secondary">
                        Menampilkan <span className="font-bold text-primary">{ringkasan.jumlah}</span> jalur
                        {filter.region ? ` di ${filter.region}` : ''}
                    </p>
                </div>

                <div className="grid gap-5 lg:grid-cols-[26rem_minmax(0,1fr)] xl:grid-cols-[27.5rem_minmax(0,1fr)]">
                    {/* Kolom kiri: Pencarian bulat, pil cepat, pemilih wilayah, dan kartu jalur interaktif */}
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
                                    {item.jumlah !== null ? (
                                        <span
                                            data-angka=""
                                            className={kelas(
                                                'rounded-full px-1.5 py-0.5 text-label font-bold',
                                                item.aktif ? 'bg-on-brand/20 text-on-brand' : 'bg-surface-sunken text-muted',
                                            )}
                                        >
                                            {item.jumlah}
                                        </span>
                                    ) : null}
                                </button>
                            ))}
                        </div>

                        {/* Pemilih wilayah / daerah yang bebas diganti kapan saja + pintasan ubah preferensi */}
                        {daftarWilayah.length > 0 ? (
                            <div className="space-y-2.5 rounded-kartu border border-subtle bg-surface-sunken/70 p-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <span className="block text-label font-bold text-primary">
                                            Daerah &amp; minat pendakian
                                        </span>
                                        {(preferensiWilayah || targetGunung || preferensiKawasan.length > 0) ? (
                                            <span className="mt-0.5 block text-label text-secondary">
                                                Prioritas: {[
                                                    targetGunung ? targetGunung.nama : null,
                                                    preferensiWilayah || (preferensiKawasan[0]?.label ?? null),
                                                    preferensiGaya,
                                                ].filter(Boolean).join(' · ')}
                                            </span>
                                        ) : null}
                                    </div>
                                    <Link
                                        href={profile.url()}
                                        className={kelas(tombolTautan, 'px-3 py-1.5 text-label')}
                                    >
                                        Ubah preferensi
                                    </Link>
                                </div>
                                <div role="group" aria-label="Saring daerah pendakian" className="flex flex-wrap gap-1.5">
                                    <button
                                        type="button"
                                        aria-pressed={filter.region === ''}
                                        onClick={() => terapkan(draf, '')}
                                        className={kelas(
                                            'min-h-11 rounded-full border px-3 text-label font-semibold transition-colors',
                                            filter.region === ''
                                                ? 'border-brand-700 bg-brand-700 text-on-brand'
                                                : 'border-subtle bg-surface text-secondary hover:border-control hover:text-primary',
                                            fokusTerlihat,
                                            umpanTekan,
                                        )}
                                    >
                                        Semua daerah
                                    </button>
                                    {preferensiWilayah && daftarWilayah.includes(preferensiWilayah) ? (
                                        <button
                                            type="button"
                                            aria-pressed={filter.region === preferensiWilayah}
                                            onClick={() => terapkan(draf, filter.region === preferensiWilayah ? '' : preferensiWilayah)}
                                            className={kelas(
                                                'min-h-11 rounded-full border px-3 text-label font-bold transition-colors',
                                                filter.region === preferensiWilayah
                                                    ? 'border-brand-700 bg-brand-700 text-on-brand'
                                                    : 'border-brand-300 bg-brand-50 text-brand-900 hover:bg-brand-100',
                                                fokusTerlihat,
                                                umpanTekan,
                                            )}
                                        >
                                            Daerah saya: {preferensiWilayah}
                                        </button>
                                    ) : null}
                                    {daftarWilayah
                                        .filter((prov) => prov !== preferensiWilayah)
                                        .map((provinsi) => {
                                            const aktif = filter.region === provinsi;
                                            return (
                                                <button
                                                    key={provinsi}
                                                    type="button"
                                                    aria-pressed={aktif}
                                                    onClick={() => terapkan(draf, aktif ? '' : provinsi)}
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
                                    {targetGunung ? (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setCari(targetGunung.nama);
                                                kunjungi({ search: targetGunung.nama });
                                            }}
                                            className={kelas(
                                                'min-h-11 rounded-full border border-brand-300 bg-brand-50 px-3 text-label font-bold text-brand-900 transition-colors hover:bg-brand-100',
                                                fokusTerlihat,
                                                umpanTekan,
                                            )}
                                        >
                                            Target: {targetGunung.nama}
                                        </button>
                                    ) : null}
                                </div>
                            </div>
                        ) : null}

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
                                description="Coba ubah kata pencarian, ganti daerah, atau pilih Semua."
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
                                        <KartuJalur
                                            jalur={t}
                                            kataBelumDinilai={kataBelumDinilai}
                                            disorot={sorot === t.id}
                                            onPilih={setSorot}
                                            dibandingkan={bandingPilihan.some((item) => item.id === t.id)}
                                            bandingPenuh={bandingPilihan.length >= 3}
                                            onToggleBanding={toggleBanding}
                                        />
                                    </li>
                                ))}
                            </ul>
                        )}

                        {bandingPilihan.length > 0 ? (
                            <div
                                role="region"
                                aria-label="Baki pilihan banding jalur"
                                className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-2.5 rounded-utama border border-brand-700 bg-surface p-3.5 shadow-overlay"
                            >
                                <div className="min-w-0">
                                    <p data-angka="" className="text-meta font-extrabold text-primary">
                                        {bandingPilihan.length} dari 3 jalur dipilih
                                    </p>
                                    <p className="wrap-break-word text-label text-secondary">
                                        {bandingPilihan.map((j) => j.name).join(' · ')}
                                    </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-2">
                                    <Button variant="ghost" size="sm" onClick={() => setBandingPilihan([])} className="rounded-full!">
                                        Reset
                                    </Button>
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        href={trailsCompare.url({ query: { trails: bandingPilihan.map((j) => j.id).join(',') } })}
                                        className="rounded-full! px-4!"
                                    >
                                        {bandingPilihan.length >= 2 ? `Bandingkan (${bandingPilihan.length})` : 'Pilih di Bandingkan'}
                                    </Button>
                                </div>
                            </div>
                        ) : null}

                        <Pagination links={trails.links} />
                    </section>

                    {/* Kolom kanan: Peta MapLibre Satelit | Topografi penuh lengket + panel detail jalur */}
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
                            <div className="space-y-4">
                                <EmptyState
                                    jenis="menunggu"
                                    title="Peta belum tersedia"
                                    menunggu="Menunggu kurator Memount menggambar garis rute jalur di hasil ini"
                                    description="Hanya jalur yang garis rutenya sudah terbit yang digambar di peta."
                                />
                                {pratinjauTerpilih ? (
                                    <div className="rounded-utama border border-subtle bg-surface p-5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="text-subjudul font-extrabold text-primary">{pratinjauTerpilih.name}</p>
                                            <LabelKecocokan
                                                nilai={pratinjauTerpilih.fit?.label ?? null}
                                                label={pratinjauTerpilih.fit?.labelText ?? kataBelumDinilai}
                                            />
                                            {pratinjauTerpilih.gaya ? (
                                                <span className="rounded-full bg-surface-sunken px-2.5 py-0.5 text-label font-semibold text-secondary">
                                                    {pratinjauTerpilih.gaya}
                                                </span>
                                            ) : null}
                                            {pratinjauTerpilih.tingkatTeknis ? (
                                                <span className="rounded-full border border-subtle px-2.5 py-0.5 text-label text-secondary">
                                                    Teknis: {pratinjauTerpilih.tingkatTeknis}
                                                </span>
                                            ) : null}
                                        </div>
                                        <p className="mt-1 text-label text-muted">
                                            {[pratinjauTerpilih.mountain, pratinjauTerpilih.province, pratinjauTerpilih.status?.label]
                                                .filter(Boolean)
                                                .join(' · ')}
                                        </p>
                                        {pratinjauTerpilih.panduanPemula ? (
                                            <p className="mt-2.5 text-kecil leading-relaxed text-secondary">
                                                {pratinjauTerpilih.panduanPemula}
                                            </p>
                                        ) : null}
                                        <div className="mt-4 flex flex-wrap gap-2">
                                            <Button href={pratinjauTerpilih.url} size="sm" variant="secondary" className="min-h-11 rounded-full! px-5!">
                                                Lihat detail jalur
                                            </Button>
                                            <Button
                                                href={pratinjauTerpilih.rencanaUrl ?? pratinjauTerpilih.url}
                                                size="sm"
                                                variant="primary"
                                                className="min-h-11 rounded-full! px-5!"
                                            >
                                                Rencanakan trip
                                            </Button>
                                        </div>
                                    </div>
                                ) : null}
                            </div>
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

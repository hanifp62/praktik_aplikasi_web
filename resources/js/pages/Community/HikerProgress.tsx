import { usePage } from '@inertiajs/react';
import { useMemo, useState, type ReactNode } from 'react';
import { FormulirCatatan } from '@/components/progres/FormulirCatatan';
import type { ButirPencapaian, ButirRiwayat, FormulirCatatanData, GrafikPendakianData, KabarProgres, RingkasanTahun as Ringkasan, TargetPribadiData } from '@/components/progres/types';
import type { JalurKatalog } from '@/components/trails/PemilihJalur';
import type { Penanda } from '@/components/trails/types';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { Tautan } from '@/components/ui/Tautan';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { AppLayout } from '@/layouts/AppLayout';
import { kelas } from '@/lib/kelas';
import { fotoGunung } from '@/lib/mediaGunung';
import { index as trailsIndex } from '@/routes/trails';
import type { PropsBersama } from '@/types';

interface Props extends PropsBersama {
    kosong: boolean;
    tahun: { dipilih: number; semua: number[] };
    ringkasan: Ringkasan | null;
    grafik: GrafikPendakianData | null;
    target: TargetPribadiData | null;
    pencapaian: ButirPencapaian[];
    riwayat: ButirRiwayat[];
    riwayatTerpotong: string | null;
    laporan: { terbit: number; menunggu: number; ditolak: number; terimaKasih: number };
    gunung: Penanda[];
    keteranganPeta: string;
    gunungTanpaKoordinat: string | null;
    formulirCatatan: FormulirCatatanData;
    kabar: KabarProgres | null;
    pilihanJalur?: JalurKatalog[];
}

type SaringanGaya = 'semua' | 'tektok' | 'camping';

function formatRibuan(n: number): string {
    return new Intl.NumberFormat('id-ID').format(n);
}

function formatDurasiRingkas(menit: number): string {
    const jam = Math.floor(menit / 60);
    const sisa = menit % 60;
    if (jam === 0) return `${sisa}m`;
    return sisa === 0 ? `${jam}j` : `${jam}j ${sisa}m`;
}

/**
 * Riwayat & progres pribadi persis prototipe Figma (W2-04, W3-03, W6-04):
 * - Header: "Riwayat & progres pribadi" + 3 pil interaktif (Semua, Tektok, Camping).
 * - Strip 4 metrik KPI (Total tanjakan tahun, Rekor tanjakan tertinggi, Durasi bergerak terlama, Puncak tertinggi).
 * - 2 kartu sejajar: kiri "Tanjakan per pendakian" (grafik batang vertikal bergradasi hijau),
 *   kanan "Catatan pendakian selesai" (thumbnail foto gunung, tanggal/gaya/mdpl, jarak & tanjakan, tombol Detail).
 */
export default function HikerProgress() {
    const { kosong, tahun, riwayat, formulirCatatan, kabar } = usePage<Props>().props;
    const [gayaAktif, setGayaAktif] = useState<SaringanGaya>('semua');
    const [formManualTerbuka, setFormManualTerbuka] = useState(false);

    const daftarSelesai = useMemo(() => {
        const selesai = riwayat.filter((item) => item.keadaan !== 'batal');
        if (gayaAktif === 'semua') return selesai;

        return selesai.filter((item) => {
            const jenis = (item.jenisTrip ?? item.baris).toLowerCase();
            return gayaAktif === 'tektok' ? jenis.includes('tektok') : jenis.includes('camping');
        });
    }, [riwayat, gayaAktif]);

    const metrik = useMemo(() => {
        const totalNaik = daftarSelesai.reduce((acc, item) => acc + (item.naikAngka ?? 0), 0);
        const rekorNaik = daftarSelesai.reduce((maks, item) => Math.max(maks, item.naikAngka ?? 0), 0);
        const terlamaMenit = daftarSelesai.reduce((maks, item) => Math.max(maks, item.menitBergerak ?? 0), 0);
        const puncakTertinggi = daftarSelesai.reduce((maks, item) => Math.max(maks, item.mdplAngka ?? 0), 0);

        return {
            jumlah: daftarSelesai.length,
            totalNaik,
            rekorNaik,
            terlamaMenit,
            puncakTertinggi,
        };
    }, [daftarSelesai]);

    const batang = useMemo(() => {
        const urutKronologis = [...daftarSelesai].reverse().slice(-6);
        const maksNaik = Math.max(800, ...urutKronologis.map((b) => b.naikAngka ?? 0));
        const skalaAtas = Math.ceil(maksNaik / 200) * 200;

        return {
            skalaAtas,
            items: urutKronologis.map((item) => {
                const namaPendek = item.nama.split(' via ')[0] ?? item.nama;
                const nilai = item.naikAngka ?? 0;
                return {
                    kunci: item.kunci,
                    label: `${item.bulan ?? ''} · ${namaPendek}`.replace(/^ · /, ''),
                    nilai,
                    tinggiPct: Math.max(12, Math.round((nilai / skalaAtas) * 100)),
                };
            }),
        };
    }, [daftarSelesai]);

    return (
        <div className="py-6 lg:py-8">
            <div className="mx-auto max-w-[1360px] space-y-6 px-4 sm:px-6 lg:px-8">
                {/* Baris judul + 3 pil saringan gaya (Figma W2-04 & W6-04) */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <h1 className="text-halaman font-extrabold tracking-tight text-primary">
                        Riwayat &amp; progres pribadi
                    </h1>

                    {!kosong ? (
                        <div role="group" aria-label="Saring riwayat menurut gaya pendakian" className="flex flex-wrap items-center gap-2">
                            {(
                                [
                                    { id: 'semua', label: 'Semua' },
                                    { id: 'tektok', label: 'Tektok' },
                                    { id: 'camping', label: 'Camping' },
                                ] as const
                            ).map((opsi) => {
                                const terpilih = gayaAktif === opsi.id;
                                return (
                                    <button
                                        key={opsi.id}
                                        type="button"
                                        aria-pressed={terpilih}
                                        onClick={() => setGayaAktif(opsi.id)}
                                        className={kelas(
                                            'min-h-11 rounded-full border px-4 text-meta font-semibold transition-colors',
                                            terpilih
                                                ? 'border-brand-700 bg-brand-700 text-on-brand'
                                                : 'border-subtle bg-surface text-secondary hover:border-control hover:text-primary',
                                            fokusTerlihat,
                                            umpanTekan,
                                        )}
                                    >
                                        {opsi.label}
                                    </button>
                                );
                            })}
                        </div>
                    ) : null}
                </div>

                {kabar ? (
                    <p role="status" className="rounded-kartu border border-brand-300 bg-brand-100 px-4 py-3 text-kecil font-semibold text-brand-900">
                        {kabar.teks}
                    </p>
                ) : null}

                {kosong ? (
                    <EmptyState
                        jenis="pertama"
                        title="Belum ada pendakian yang tercatat"
                        description="Selesaikan pendakian lewat Memount Mobile GPS atau catat pendakian manual untuk mulai membangun grafik progres pribadi Anda."
                    >
                        <div className="flex flex-wrap justify-center gap-3">
                            <Button href={trailsIndex.url()} className="rounded-full!">
                                Jelajah &amp; peta
                            </Button>
                            <Button variant="secondary" onClick={() => setFormManualTerbuka(true)} className="rounded-full!">
                                Catat pendakian manual
                            </Button>
                        </div>
                    </EmptyState>
                ) : (
                    <>
                        {/* Strip 4 metrik KPI (Figma W2-04 & W6-04) */}
                        <dl className="grid grid-cols-2 divide-y divide-subtle rounded-utama border border-subtle bg-surface sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                            <div className="p-5 sm:p-6">
                                <dt className="text-label text-muted">Total tanjakan {tahun.dipilih}</dt>
                                <dd data-angka="" className="mt-1.5 text-halaman font-extrabold text-brand-ink">
                                    {`${formatRibuan(metrik.totalNaik)} m`}
                                </dd>
                                <p className="mt-1 text-label text-secondary">{metrik.jumlah} pendakian selesai</p>
                            </div>
                            <div className="p-5 sm:p-6">
                                <dt className="text-label text-muted">Rekor tanjakan tertinggi</dt>
                                <dd data-angka="" className="mt-1.5 text-halaman font-extrabold text-primary">
                                    {metrik.rekorNaik > 0 ? `↑${formatRibuan(metrik.rekorNaik)} m` : '-'}
                                </dd>
                                <p className="mt-1 text-label text-secondary">Rekor pribadi terbaik</p>
                            </div>
                            <div className="p-5 sm:p-6">
                                <dt className="text-label text-muted">Durasi bergerak terlama</dt>
                                <dd data-angka="" className="mt-1.5 text-halaman font-extrabold text-primary">
                                    {metrik.terlamaMenit > 0 ? formatDurasiRingkas(metrik.terlamaMenit) : '-'}
                                </dd>
                                <p className="mt-1 text-label text-secondary">Terekam via Mobile GPS</p>
                            </div>
                            <div className="p-5 sm:p-6">
                                <dt className="text-label text-muted">Puncak tertinggi</dt>
                                <dd data-angka="" className="mt-1.5 text-halaman font-extrabold text-primary">
                                    {metrik.puncakTertinggi > 0 ? `${formatRibuan(metrik.puncakTertinggi)} mdpl` : '-'}
                                </dd>
                                <p className="mt-1 text-label text-secondary">Catatan pribadi</p>
                            </div>
                        </dl>

                        {/* 2 kartu berdampingan: Grafik tanjakan per pendakian + Catatan pendakian selesai */}
                        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
                            {/* Kiri: Tanjakan per pendakian */}
                            <section aria-labelledby="judul-grafik-tanjakan" className="rounded-utama border border-subtle bg-surface p-6 lg:col-span-5">
                                <h2 id="judul-grafik-tanjakan" className="text-subjudul font-extrabold text-primary">
                                    Tanjakan per pendakian
                                </h2>

                                {batang.items.length === 0 ? (
                                    <p className="mt-6 text-kecil text-secondary">
                                        Belum ada data tanjakan untuk gaya pendakian ini.
                                    </p>
                                ) : (
                                    <div className="mt-6">
                                        <div className="relative flex h-60 items-end gap-4 border-b border-subtle pl-12 pr-2 pt-8">
                                            {/* Garis referensi horizontal */}
                                            {[1, 0.5, 0].map((rasio) => {
                                                const angkaGaris = Math.round(batang.skalaAtas * rasio);
                                                return (
                                                    <div
                                                        key={rasio}
                                                        aria-hidden="true"
                                                        style={{ bottom: `${rasio * 100}%` }}
                                                        className="pointer-events-none absolute inset-x-0 flex items-center"
                                                    >
                                                        <span className="w-11 text-left text-label text-muted tabular-nums">{angkaGaris} m</span>
                                                        <span className="h-px flex-1 border-t border-dashed border-subtle" />
                                                    </div>
                                                );
                                            })}

                                            {/* Batang vertikal */}
                                            <div className="relative z-10 flex h-full w-full items-end justify-around gap-4">
                                                {batang.items.map((b, idx) => {
                                                    const terbaru = idx === batang.items.length - 1;
                                                    return (
                                                        <div key={b.kunci} className="flex h-full max-w-20 flex-1 flex-col items-center justify-end">
                                                            <span data-angka="" className="mb-1.5 text-label font-extrabold text-primary">
                                                                {formatRibuan(b.nilai)} m
                                                            </span>
                                                            <div
                                                                style={{ height: `${b.tinggiPct}%` }}
                                                                className={kelas(
                                                                    'w-full max-w-14 rounded-t-kartu transition-all',
                                                                    terbaru ? 'bg-brand-700' : 'bg-brand-500/75',
                                                                )}
                                                            />
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        <div className="mt-2.5 flex justify-around gap-4 pl-12 pr-2">
                                            {batang.items.map((b) => (
                                                <span key={b.kunci} className="max-w-24 flex-1 truncate text-center text-label text-muted">
                                                    {b.label}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </section>

                            {/* Kanan: Catatan pendakian selesai */}
                            <section aria-labelledby="judul-catatan-selesai" className="rounded-utama border border-subtle bg-surface p-6 lg:col-span-7">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h2 id="judul-catatan-selesai" className="text-subjudul font-extrabold text-primary">
                                        Catatan pendakian selesai
                                    </h2>
                                    <button
                                        type="button"
                                        onClick={() => setFormManualTerbuka((v) => !v)}
                                        className={kelas(
                                            'inline-flex min-h-11 items-center gap-1.5 rounded-full border border-subtle bg-surface-sunken px-3.5 text-label font-bold text-primary hover:border-control',
                                            fokusTerlihat,
                                        )}
                                    >
                                        <Icon name="plus" size={16} />
                                        <span>Catat manual</span>
                                    </button>
                                </div>

                                {daftarSelesai.length === 0 ? (
                                    <p className="mt-5 text-kecil text-secondary">
                                        Belum ada pendakian bergaya {gayaAktif === 'tektok' ? 'Tektok' : 'Camping'} pada {tahun.dipilih}.
                                    </p>
                                ) : (
                                    <ul className="mt-4 divide-y divide-subtle">
                                        {daftarSelesai.map((item) => (
                                            <li key={item.kunci} className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-1 last:pb-0">
                                                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                                                    <img
                                                        src={fotoGunung(item.slug || item.nama, item.foto)}
                                                        alt=""
                                                        aria-hidden="true"
                                                        className="h-14 w-16 shrink-0 rounded-control object-cover"
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="truncate text-kecil font-extrabold text-primary">{item.nama}</p>
                                                        <p className="mt-0.5 truncate text-label text-muted">
                                                            {[item.tanggalLengkap ?? item.tanggal, item.jenisLabel, item.mdpl].filter(Boolean).join(' · ')}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex shrink-0 items-center gap-4">
                                                    <div className="flex items-center gap-3 text-meta tabular-nums">
                                                        {item.jarakTeks ? <span className="text-secondary">{item.jarakTeks}</span> : null}
                                                        {item.naikTeks ? <span className="font-extrabold text-brand-ink">{item.naikTeks}</span> : null}
                                                    </div>
                                                    {item.url ? (
                                                        <Tautan
                                                            href={item.url}
                                                            className={kelas(
                                                                'inline-flex min-h-11 items-center rounded-full border border-subtle bg-surface-sunken px-4 text-label font-bold text-primary hover:border-brand-700 hover:text-brand-ink',
                                                                fokusTerlihat,
                                                            )}
                                                        >
                                                            Detail
                                                        </Tautan>
                                                    ) : (
                                                        <span className="inline-flex min-h-11 items-center rounded-full bg-surface-sunken px-3 text-label font-semibold text-muted">
                                                            Manual
                                                        </span>
                                                    )}
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </section>
                        </div>
                    </>
                )}

                {formManualTerbuka ? (
                    <section aria-label="Formulir catatan pendakian manual" className="rounded-utama border border-subtle bg-surface p-6">
                        <div className="mb-4 flex items-center justify-between gap-3">
                            <h2 className="text-subjudul font-extrabold text-primary">Catat pendakian di luar trip</h2>
                            <button
                                type="button"
                                onClick={() => setFormManualTerbuka(false)}
                                className="inline-flex min-h-11 items-center px-3 text-meta font-semibold text-secondary hover:text-primary"
                            >
                                Tutup
                            </button>
                        </div>
                        <FormulirCatatan formulir={formulirCatatan} ubah={null} onSelesai={() => setFormManualTerbuka(false)} />
                    </section>
                ) : null}
            </div>
        </div>
    );
}

HikerProgress.layout = (page: ReactNode) => <AppLayout>{page}</AppLayout>;

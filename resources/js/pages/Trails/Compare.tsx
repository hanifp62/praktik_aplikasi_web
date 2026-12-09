import { router, usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import { PemilihBanding, type OpsiBanding } from '@/components/trails/banding/PemilihBanding';
import type { BarisBanding, KolomJalur } from '@/components/trails/banding/TabelBanding';
import type { TautanAktif } from '@/components/trails/banding/LembarBagikan';
import { LabelKecocokan } from '@/components/trails/LabelKecocokan';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { Tautan } from '@/components/ui/Tautan';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { AppLayout } from '@/layouts/AppLayout';
import { kelas } from '@/lib/kelas';
import { fotoGunung } from '@/lib/mediaGunung';
import { store as buatTautanBagikan } from '@/routes/shares';
import { index as trailsIndex } from '@/routes/trails';
import type { PropsBersama } from '@/types';

interface KolomJalurLengkap extends KolomJalur {
    slug?: string;
    province?: string | null;
    mdpl?: string | null;
    jumlahPos?: string;
    gaya?: string;
    foto?: string;
}

interface Props extends PropsBersama {
    pilihan: { maks: number; opsi: OpsiBanding[] };
    jumlahTersimpan: number;
    pesan: string[];
    jalur: KolomJalurLengkap[];
    baris: BarisBanding[];
    beda: { fit: boolean | null; status: boolean | null; laporan: boolean | null; izin: boolean | null };
    profil: string | null;
    hariLaporan: number;
    kataBelumDinilai: string;
    tautanAktif: TautanAktif[];
    hariBerlakuTautan: number;
    pengumuman: string;
}

/**
 * Bandingkan jalur secara netral persis prototipe Figma (W2-06 & W4-05):
 * - Judul "Bandingkan N jalur secara netral" + tombol kanan "Salin tautan banding"
 *   yang memanggil POST /trails/shares asli, menyalin tautan baca-saja `/b/{token}`,
 *   dan berubah menjadi pil hijau "Tautan baca-saja disalin".
 * - Tabel putih bersih dengan foto gunung di kepala kolom, pil Route Fit, 7 baris ringkas
 *   (Jarak tempuh, Total tanjakan, Estimasi waktu, Jumlah pos, Gaya pendakian, Status resmi, Sumber air),
 *   dan tombol setara "Lihat detail jalur" di dasar setiap kolom.
 */
export default function Compare() {
    const { flash, pilihan, pesan, jalur, baris, kataBelumDinilai, pengumuman } = usePage<Props>().props;
    const [sedangBuatTautan, setSedangBuatTautan] = useState(false);
    const [tautanDisalin, setTautanDisalin] = useState<string | null>(null);
    const [ubahPilihanTerbuka, setUbahPilihanTerbuka] = useState(false);

    useEffect(() => {
        const baru = flash.tautanBagikan;
        if (baru?.url) {
            setTautanDisalin(baru.url);
            if (typeof navigator !== 'undefined' && navigator.clipboard) {
                void navigator.clipboard.writeText(baru.url).catch(() => {});
            }
        }
    }, [flash.tautanBagikan]);

    const salinTautanBanding = () => {
        if (jalur.length < 2) return;
        setSedangBuatTautan(true);
        router.post(
            buatTautanBagikan.url(),
            { trails: jalur.map((j) => j.id) },
            {
                preserveScroll: true,
                onFinish: () => setSedangBuatTautan(false),
            },
        );
    };

    const nilaiBaris = (kunci: string, idx: number): string => {
        return baris.find((b) => b.kunci === kunci)?.nilai[idx] ?? '-';
    };

    const tujuhBaris = [
        { label: 'Jarak tempuh', ambil: (_j: KolomJalurLengkap, idx: number) => nilaiBaris('jarak', idx) },
        { label: 'Total tanjakan', ambil: (_j: KolomJalurLengkap, idx: number) => {
            const v = nilaiBaris('tanjakan', idx);
            return v === '-' || v === 'Belum dicatat' ? v : `↑${v}`;
        } },
        { label: 'Estimasi waktu', ambil: (_j: KolomJalurLengkap, idx: number) => nilaiBaris('waktu', idx) },
        { label: 'Jumlah pos', ambil: (j: KolomJalurLengkap) => j.jumlahPos ?? '-' },
        { label: 'Gaya pendakian', ambil: (j: KolomJalurLengkap, idx: number) => j.gaya ?? (nilaiBaris('berkemah', idx) === 'Bisa' ? 'Camping' : 'Tektok') },
        { label: 'Status resmi', ambil: (j: KolomJalurLengkap) => j.status?.label ?? 'Belum diketahui' },
        { label: 'Sumber air', ambil: (_j: KolomJalurLengkap, idx: number) => nilaiBaris('air', idx) },
    ];

    return (
        <div className="py-6 lg:py-8">
            <div className="mx-auto max-w-[1360px] space-y-6 px-4 sm:px-6 lg:px-8">
                {/* Baris judul + tombol Salin tautan banding (Figma W2-06 & W4-05) */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-halaman font-extrabold tracking-tight text-primary">
                            {jalur.length >= 2 ? `Bandingkan ${jalur.length} jalur secara netral` : 'Bandingkan jalur secara netral'}
                        </h1>
                        <p className="mt-1 text-kecil text-secondary">
                            Tidak ada peringkat atau skor persen. Bandingkan angka fisik, status resmi, dan kecocokan secara berdampingan.
                        </p>
                    </div>

                    {jalur.length >= 2 ? (
                        <div className="flex flex-wrap items-center gap-2">
                            {tautanDisalin ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (typeof navigator !== 'undefined' && navigator.clipboard) {
                                            void navigator.clipboard.writeText(tautanDisalin).catch(() => {});
                                        }
                                    }}
                                    className={kelas(
                                        'inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-700 px-5 text-meta font-bold text-on-brand',
                                        fokusTerlihat,
                                        umpanTekan,
                                    )}
                                >
                                    <Icon name="check" size={16} />
                                    <span>Tautan baca-saja disalin</span>
                                </button>
                            ) : (
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    processing={sedangBuatTautan}
                                    onClick={salinTautanBanding}
                                    className="rounded-full! px-5!"
                                >
                                    <Icon name="link-simple" size={16} />
                                    Salin tautan banding
                                </Button>
                            )}
                        </div>
                    ) : null}
                </div>

                {tautanDisalin ? (
                    <Alert variant="success">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="min-w-0 break-all">
                                Tautan perbandingan baca-saja siap dibagikan:{' '}
                                <a href={tautanDisalin} target="_blank" rel="noreferrer" className="font-bold underline">
                                    {tautanDisalin}
                                </a>
                            </p>
                            <button
                                type="button"
                                onClick={() => setTautanDisalin(null)}
                                className="inline-flex min-h-11 shrink-0 items-center font-bold underline"
                            >
                                Buat baru
                            </button>
                        </div>
                    </Alert>
                ) : null}

                {pesan.length > 0 ? (
                    <Alert variant="info">
                        <ul className="space-y-1">
                            {pesan.map((p) => (
                                <li key={p}>{p}</li>
                            ))}
                        </ul>
                    </Alert>
                ) : null}

                {jalur.length === 0 ? (
                    <EmptyState
                        jenis="pertama"
                        title="Belum ada jalur yang dibandingkan"
                        description={`Simpan minimal dua jalur (maksimal ${pilihan.maks} jalur) dari Jelajah & peta untuk membandingkannya secara netral.`}
                    >
                        <Button href={trailsIndex.url()} className="rounded-full!">
                            Jelajah &amp; peta
                        </Button>
                    </EmptyState>
                ) : (
                    <div className="relative overflow-x-auto rounded-utama border border-subtle bg-surface">
                        <table className="w-full min-w-[720px] table-fixed border-collapse text-left">
                            <thead>
                                <tr className="border-b border-subtle">
                                    <th scope="col" className="w-48 p-5 align-bottom text-label font-semibold text-muted">
                                        Aspek jalur
                                    </th>
                                    {jalur.map((j) => (
                                        <th key={j.id} scope="col" className="p-5 align-top">
                                            <div className="space-y-2.5">
                                                <div className="overflow-hidden rounded-kartu bg-surface-sunken">
                                                    <img
                                                        src={fotoGunung(j.slug || j.name, j.foto)}
                                                        alt={`${j.name}${j.mountain ? `, ${j.mountain}` : ''}`}
                                                        className="h-32 w-full object-cover"
                                                    />
                                                </div>
                                                <div className="space-y-1.5">
                                                    <p className="text-subjudul font-extrabold text-primary">
                                                        <Tautan href={j.url} className="hover:text-brand-ink hover:underline">
                                                            {j.name}
                                                        </Tautan>
                                                    </p>
                                                    <div>
                                                        <LabelKecocokan nilai={j.fit?.label ?? null} label={j.fit?.labelText ?? kataBelumDinilai} />
                                                    </div>
                                                </div>
                                            </div>
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-subtle">
                                {tujuhBaris.map((barisItem) => (
                                    <tr key={barisItem.label}>
                                        <th scope="row" className="px-5 py-3.5 text-meta font-semibold text-secondary">
                                            {barisItem.label}
                                        </th>
                                        {jalur.map((j, idx) => (
                                            <td key={j.id} data-angka="" className="px-5 py-3.5 text-kecil font-semibold text-primary">
                                                {barisItem.ambil(j, idx)}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="border-t border-subtle">
                                    <td className="p-5" />
                                    {jalur.map((j) => (
                                        <td key={j.id} className="p-5">
                                            <Button
                                                variant="secondary"
                                                size="sm"
                                                href={j.url}
                                                className="w-full rounded-full! border-subtle! bg-surface-sunken!"
                                            >
                                                Lihat detail jalur
                                            </Button>
                                        </td>
                                    ))}
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}

                <p className="text-label text-muted">
                    Status resmi menjelaskan ketentuan pengelola, bukan jaminan keselamatan.
                </p>

                {pilihan.opsi.length >= 2 ? (
                    <div className="space-y-3">
                        <button
                            type="button"
                            onClick={() => setUbahPilihanTerbuka((v) => !v)}
                            className={kelas('inline-flex min-h-11 items-center gap-1.5 text-meta font-bold text-brand-ink hover:underline', fokusTerlihat)}
                        >
                            <Icon name="sliders-horizontal" size={16} />
                            <span>{ubahPilihanTerbuka ? 'Tutup pemilih jalur' : `Ubah jalur yang dibandingkan (${pilihan.opsi.length} tersimpan)`}</span>
                        </button>
                        {ubahPilihanTerbuka ? <PemilihBanding pilihan={pilihan} urutan={jalur.map((j) => j.id)} /> : null}
                    </div>
                ) : null}

                <p role="status" className="sr-only">
                    {pengumuman}
                </p>
            </div>
        </div>
    );
}

Compare.layout = (page: ReactNode) => <AppLayout>{page}</AppLayout>;

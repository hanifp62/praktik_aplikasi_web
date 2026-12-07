import { router, usePage } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';
import { AngkaPendakian } from '@/components/community/AngkaPendakian';
import { LaporanPendakian } from '@/components/community/LaporanPendakian';
import { PetaGaris } from '@/components/community/PetaGaris';
import type { AngkaRingkasan, LaporanRingkasan, TanggaRingkasan } from '@/components/community/ringkasan';
import type { GarisGeoJson } from '@/components/community/types';
import { ProfilElevasi } from '@/components/trails/ProfilElevasi';
import type { PosJalur, ProfilElevasiData } from '@/components/trails/rinci/types';
import type { Penanda } from '@/components/trails/types';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Dialog } from '@/components/ui/Lembar';
import { Tautan } from '@/components/ui/Tautan';
import { fokusTerlihat } from '@/components/ui/gaya';
import { AppLayout } from '@/layouts/AppLayout';
import { kelas } from '@/lib/kelas';
import { fotoGunung, MEDIA_STATIS } from '@/lib/mediaGunung';
import { progress } from '@/routes';
import { destroy } from '@/routes/hike/track';
import { show as trailShow } from '@/routes/trails';
import type { PropsBersama } from '@/types';

interface WaktuPosItem {
    urutan: number;
    nama: string;
    elevasi: string | null;
    waktu: string | null;
    puncak: boolean;
    tercapai: boolean;
}

interface Props extends PropsBersama {
    jalur: { nama: string; slug: string; gunung?: string | null; provinsi?: string | null; url?: string; wilayah: string };
    jenisTrip?: string;
    waktuPos?: WaktuPosItem[];
    varian: 'selesai' | 'batal';
    tanggal: string;
    hasil: string;
    posTerjauh: string | null;
    sesiDimulai: boolean;
    angka: AngkaRingkasan | null;
    tangga: TanggaRingkasan | null;
    banding: string | null;
    pencapaian: string[];
    tingkat: { kalimat: string; url: string } | null;
    laporan: LaporanRingkasan | null;
    jejak: { geometri: GarisGeoJson } | null;
    jejakTersimpan: { sesi: number } | null;
    sesiId: number | null;
    rekamJejak: boolean;
    garisJalur: GarisGeoJson | null;
    penandaPos: Penanda[];
    profil: ProfilElevasiData | null;
    pos: PosJalur[];
    catatan: string | null;
    peringatanFoto: string | null;
}

/**
 * Detail aktivitas pendakian persis prototipe Figma (W2-05):
 * - Tautan kembali "< Kembali ke Riwayat & progres"
 * - Judul jalur + lencana "Selesai" + subjudul "{nama} · {tanggal} · {jenisTrip} · Terekam via Mobile GPS"
 * - 2 foto berdampingan (foto gunung & citra udara kawasan)
 * - Strip 4 metrik KPI (Jarak tempuh, Total tanjakan, Waktu bergerak, Titik tertinggi)
 * - 2 kartu bawah: kiri "Grafik elevasi terekam", kanan "Catatan waktu pos" berurutan dengan jam tiba
 *   dan tombol "Lihat detail jalur".
 */
export default function HikeSummary() {
    const {
        auth,
        flash,
        jalur,
        jenisTrip = 'Pendakian',
        waktuPos = [],
        varian,
        tanggal,
        hasil,
        sesiDimulai,
        angka,
        laporan,
        jejak,
        jejakTersimpan,
        garisJalur,
        penandaPos,
        profil,
        catatan,
        peringatanFoto,
    } = usePage<Props>().props;

    const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);
    const [menghapus, setMenghapus] = useState(false);

    const hapusJejak = () => {
        if (!jejakTersimpan) return;
        setMenghapus(true);
        setKonfirmasiHapus(false);
        router.delete(destroy.url(jejakTersimpan.sesi), {
            preserveScroll: true,
            onFinish: () => setMenghapus(false),
        });
    };

    const namaPendekGunung = (jalur.gunung ?? jalur.nama).replace(/^Gunung\s+/i, '');

    return (
        <div className="py-6 lg:py-8">
            <div className="mx-auto max-w-[1200px] space-y-6 px-4 sm:px-6 lg:px-8">
                <Tautan
                    href={progress.url()}
                    className={kelas('inline-flex min-h-11 items-center gap-1.5 text-meta font-bold text-brand-ink hover:underline', fokusTerlihat)}
                >
                    <Icon name="arrow-left" size={16} />
                    <span>Kembali ke Riwayat &amp; progres</span>
                </Tautan>

                <div>
                    <div className="flex flex-wrap items-center gap-3">
                        <h1 className="text-halaman font-extrabold tracking-tight text-primary">{jalur.nama}</h1>
                        <span
                            className={kelas(
                                'inline-flex items-center gap-1 rounded-full px-3 py-1 text-label font-bold',
                                varian === 'selesai' ? 'bg-fit-cocok text-fit-cocok-teks' : 'bg-surface-sunken text-secondary',
                            )}
                        >
                            {varian === 'selesai' ? <Icon name="check" size={16} /> : null}
                            <span>{hasil}</span>
                        </span>
                    </div>
                    <p className="mt-1.5 text-kecil text-secondary">
                        {[auth.user?.name, tanggal, jenisTrip, varian === 'selesai' ? 'Terekam via Mobile GPS' : null].filter(Boolean).join(' · ')}
                    </p>
                </div>

                {flash.status ? (
                    <p id="kabar-ringkasan" role="status" className="rounded-kartu border border-brand-300 bg-brand-100 p-4 text-sm font-semibold text-brand-900">
                        {flash.status}
                    </p>
                ) : null}

                {peringatanFoto ? (
                    <p role="alert" className="rounded-kartu border border-warn-300 bg-warn-100 p-4 text-sm font-bold text-warn-900">
                        {peringatanFoto}
                    </p>
                ) : null}

                {varian === 'batal' ? (
                    <div className="rounded-utama border border-subtle bg-surface p-6">
                        <p className="max-w-prose text-isi text-primary">
                            {sesiDimulai
                                ? 'Pendakian ini dihentikan sesudah dimulai lalu dibatalkan, jadi jarak, waktu, dan pos yang dicapai tidak dihitung.'
                                : 'Trip ini dibatalkan sebelum pendakian dimulai.'}
                        </p>
                    </div>
                ) : (
                    <>
                        {/* 2 foto berdampingan persis Figma W2-05 */}
                        <section aria-label="Dokumentasi visual pendakian" className="grid gap-4 sm:grid-cols-2">
                            <div className="overflow-hidden rounded-utama border border-subtle bg-surface-sunken">
                                <img
                                    src={fotoGunung(`${jalur.slug} ${jalur.nama}`)}
                                    alt={`${jalur.nama}${jalur.wilayah ? `, ${jalur.wilayah}` : ''}`}
                                    className="h-64 w-full object-cover"
                                />
                            </div>
                            <div className="overflow-hidden rounded-utama border border-subtle bg-surface-sunken">
                                <img
                                    src={MEDIA_STATIS.kawahSatelit}
                                    alt={`Citra udara kawasan ${jalur.nama}`}
                                    className="h-64 w-full object-cover"
                                />
                            </div>
                        </section>

                        {/* 4 metrik KPI horizontal (Figma W2-05) */}
                        {angka ? (
                            <dl className="grid grid-cols-2 divide-y divide-subtle rounded-utama border border-subtle bg-surface sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                                <div className="p-5">
                                    <dt className="text-label text-muted">Jarak tempuh</dt>
                                    <dd data-angka="" className="mt-1 text-bagian font-extrabold text-primary">
                                        {angka.jarak ?? '-'}
                                    </dd>
                                </div>
                                <div className="p-5">
                                    <dt className="text-label text-muted">Total tanjakan</dt>
                                    <dd data-angka="" className="mt-1 text-bagian font-extrabold text-brand-ink">
                                        {angka.naik ?? '-'}
                                    </dd>
                                </div>
                                <div className="p-5">
                                    <dt className="text-label text-muted">Waktu bergerak</dt>
                                    <dd data-angka="" className="mt-1 text-bagian font-extrabold text-primary">
                                        {angka.waktu ?? '-'}
                                    </dd>
                                </div>
                                <div className="p-5">
                                    <dt className="text-label text-muted">Titik tertinggi</dt>
                                    <dd data-angka="" className="mt-1 text-bagian font-extrabold text-primary">
                                        {angka.tertinggi ? `${angka.tertinggi.replace(/\s*m$/, '')} mdpl` : '-'}
                                    </dd>
                                </div>
                            </dl>
                        ) : null}

                        {/* 2 kartu sejajar: Grafik elevasi terekam + Catatan waktu pos */}
                        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
                            <section aria-labelledby="judul-elevasi-terekam" className="rounded-utama border border-subtle bg-surface p-6 lg:col-span-7">
                                <h2 id="judul-elevasi-terekam" className="text-subjudul font-extrabold text-primary">
                                    Grafik elevasi terekam
                                </h2>
                                <div className="mt-4">
                                    {profil ? (
                                        <ProfilElevasi profil={profil} />
                                    ) : (
                                        <p className="text-kecil text-secondary">Grafik elevasi belum tersedia untuk jalur ini.</p>
                                    )}
                                </div>
                            </section>

                            <section aria-labelledby="judul-waktu-pos" className="rounded-utama border border-subtle bg-surface p-6 lg:col-span-5">
                                <h2 id="judul-waktu-pos" className="text-subjudul font-extrabold text-primary">
                                    Catatan waktu pos
                                </h2>

                                {waktuPos.length > 0 ? (
                                    <ol className="mt-5 space-y-4">
                                        {waktuPos.map((item, idx) => (
                                            <li key={item.urutan} className="relative flex items-start justify-between gap-3 pl-6">
                                                {idx < waktuPos.length - 1 ? (
                                                    <span aria-hidden="true" className="absolute left-[5px] top-4 bottom-[-1.15rem] w-px bg-subtle" />
                                                ) : null}
                                                <span
                                                    aria-hidden="true"
                                                    className={kelas(
                                                        'absolute left-0 top-1.5 size-3 rounded-full',
                                                        item.puncak ? 'bg-aksen-pos' : 'bg-brand-700',
                                                    )}
                                                />
                                                <div className="min-w-0">
                                                    <p className="text-meta font-bold text-primary">{item.nama}</p>
                                                    {item.elevasi ? (
                                                        <p data-angka="" className="text-label text-muted">
                                                            {item.elevasi}
                                                        </p>
                                                    ) : null}
                                                </div>
                                                <span data-angka="" className="shrink-0 text-meta font-extrabold text-primary">
                                                    {item.waktu ?? '-'}
                                                </span>
                                            </li>
                                        ))}
                                    </ol>
                                ) : (
                                    <p className="mt-4 text-kecil text-secondary">Catatan waktu pos belum tersedia.</p>
                                )}

                                <div className="mt-6">
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        href={trailShow.url({ trail: jalur.slug })}
                                        className="w-full rounded-full! border-subtle! bg-surface-sunken!"
                                    >
                                        Lihat detail jalur {namaPendekGunung}
                                    </Button>
                                </div>
                            </section>
                        </div>

                        {/* Bagian tambahan terlipat rapi: Ubah angka, Laporan kondisi & Jejak GPS */}
                        <details className="rounded-utama border border-subtle bg-surface p-5">
                            <summary className="cursor-pointer text-kecil font-bold text-primary">
                                Kelola catatan angka, laporan kondisi, dan peta jejak GPS
                            </summary>
                            <div className="mt-5 space-y-6">
                                {catatan ? <p className="text-kecil text-secondary">Catatan Anda: {catatan}</p> : null}
                                {angka ? <AngkaPendakian angka={angka} /> : null}
                                {jejak ? (
                                    <Card title="Jejak GPS terekam" subtitle="Rekaman dari perangkat Anda.">
                                        <PetaGaris id="peta-jejak" geometry={jejak.geometri} markers={penandaPos} label={`Jejak pendakian Anda di ${jalur.nama}`} height="h-72" />
                                        {jejakTersimpan ? (
                                            <div className="mt-3">
                                                <Button variant="secondary" size="sm" onClick={() => setKonfirmasiHapus(true)} processing={menghapus}>
                                                    Hapus jejak ini
                                                </Button>
                                            </div>
                                        ) : null}
                                    </Card>
                                ) : garisJalur ? (
                                    <Card title="Peta jalur resmi">
                                        <PetaGaris id="peta-hasil" geometry={garisJalur} markers={penandaPos} label={`Peta jalur ${jalur.nama}`} height="h-72" />
                                    </Card>
                                ) : null}
                                {laporan ? <LaporanPendakian laporan={laporan} /> : null}
                            </div>
                        </details>
                    </>
                )}

                <Dialog
                    terbuka={konfirmasiHapus}
                    onTutup={() => setKonfirmasiHapus(false)}
                    judul="Hapus jejak pendakian ini?"
                    keterangan="Hapus jejak pendakian ini? Pendakiannya sendiri tetap tersimpan."
                    aksi={
                        <>
                            <Button variant="secondary" onClick={() => setKonfirmasiHapus(false)} disabled={menghapus}>
                                Batal
                            </Button>
                            <Button variant="danger" onClick={hapusJejak} processing={menghapus}>
                                Hapus jejak
                            </Button>
                        </>
                    }
                />
            </div>
        </div>
    );
}

HikeSummary.layout = (page: ReactNode) => <AppLayout>{page}</AppLayout>;

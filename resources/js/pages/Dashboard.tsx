import { usePage } from '@inertiajs/react';
import { type ReactNode } from 'react';
import { JalurUntukAnda } from '@/components/beranda/JalurUntukAnda';
import { KartuFase } from '@/components/beranda/KartuFase';
import type { FaseBeranda, JalurLainData, KabarBerandaData, TanggaData, TenggatBeranda } from '@/components/beranda/types';
import { GarisProfil } from '@/components/trails/GarisProfil';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Tautan } from '@/components/ui/Tautan';
import type { TitikElevasiRingkas } from '@/components/ui/VisualGunung';
import { AppLayout } from '@/layouts/AppLayout';
import { kelas } from '@/lib/kelas';
import { fotoGunung } from '@/lib/mediaGunung';
import { profile, progress } from '@/routes';
import type { PropsBersama } from '@/types';

interface ProfilRingkas {
    level: string | null;
    provinsi?: string | null;
    totalPendakian: number;
    totalTanjakanM: number;
    tertinggiM: number;
    tahun: number;
}

interface AktivitasTerakhirItem {
    id: number;
    slug?: string;
    namaJalur: string;
    gunung: string;
    provinsi: string;
    mdpl?: string | null;
    tanggal: string;
    jenisTrip: string;
    jarakKm: string | null;
    tanjakanM: string | null;
    durasi: string | null;
    profilElevasi: TitikElevasiRingkas[] | null;
    urlDetail: string;
}

interface Props extends PropsBersama {
    fase: FaseBeranda;
    tenggat: TenggatBeranda | null;
    kabar: KabarBerandaData | null;
    jalurLain: JalurLainData | null;
    tangga: TanggaData | null;
    profilRingkas?: ProfilRingkas;
    aktivitasTerakhir?: AktivitasTerakhirItem[];
}

function angkaRibuan(nilai: number): string {
    return new Intl.NumberFormat('id-ID').format(nilai);
}

function keTitikGaris(profil: TitikElevasiRingkas[] | null): Array<[number, number]> {
    if (!profil || profil.length < 2) {
        return [
            [0, 0.14],
            [0.32, 0.42],
            [0.64, 0.72],
            [0.9, 0.94],
            [1, 0.68],
        ];
    }
    const maxKm = Math.max(0.1, ...profil.map((p) => Number(p.km) || 0));
    const semuaM = profil.map((p) => Number(p.m) || 0);
    const minM = Math.min(...semuaM);
    const rentangM = Math.max(1, Math.max(...semuaM) - minM);

    return profil.map((p, idx) => [
        maxKm > 0 ? Math.min(1, Math.max(0, (Number(p.km) || 0) / maxKm)) : idx / (profil.length - 1),
        Math.min(1, Math.max(0.08, ((Number(p.m) || minM) - minM) / rentangM)),
    ]);
}

/**
 * Beranda 3-kolom persis prototipe Figma (W2-01 & W3-01):
 * - Kolom kiri: kartu profil pendaki terpusat + kartu Progres tahun berjalan.
 * - Kolom tengah: feed Aktivitas terakhir (foto gunung + Profil elevasi terekam berdampingan).
 * - Kolom kanan: kartu rencana trip mendatang (H-15 · Camping) + Cocok untuk Anda.
 */
export default function Dashboard() {
    const { auth, fase, jalurLain, jumlahSimpanan, profilRingkas, aktivitasTerakhir = [] } = usePage<Props>().props;

    const ringkas = profilRingkas ?? {
        level: null,
        provinsi: null,
        totalPendakian: 0,
        totalTanjakanM: 0,
        tertinggiM: 0,
        tahun: new Date().getFullYear(),
    };

    const namaPengguna = auth.user?.name ?? '';
    const faseDiKanan = fase.kartu.jenis === 'perjalanan' && aktivitasTerakhir.length > 0;

    return (
        <div className="py-6 lg:py-8">
            <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
                <h1 className="sr-only">Beranda Memount</h1>

                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20.5rem] lg:items-start xl:grid-cols-[16.5rem_minmax(0,1fr)_20.5rem] xl:gap-7">
                    {/* Kolom kiri (Figma W2-01 & W3-01): Kartu profil terpusat + Progres */}
                    <aside aria-label="Ringkasan profil pendaki" className="hidden space-y-5 xl:sticky xl:top-[calc(var(--kepala-atas)+var(--pesan-jaringan,0px)+1.5rem)] xl:block">
                        <section className="rounded-utama border border-subtle bg-surface p-6 text-center">
                            <div className="flex justify-center">
                                <Avatar nama={namaPengguna} foto={auth.user?.foto ?? null} ukuran={64} />
                            </div>
                            <p className="mt-3.5 text-subjudul font-extrabold text-primary">{namaPengguna}</p>
                            <p className="mt-0.5 text-label text-secondary">
                                {[ringkas.level ? `Pendaki ${ringkas.level}` : 'Pendaki', ringkas.provinsi].filter(Boolean).join(' · ')}
                            </p>

                            <dl className="mt-5 grid grid-cols-1 gap-1.5 border-t border-subtle pt-4 text-center sm:grid-cols-3">
                                <div>
                                    <dd data-angka="" className="text-kecil font-extrabold text-primary">
                                        {angkaRibuan(ringkas.totalPendakian)}
                                    </dd>
                                    <dt className="mt-0.5 text-label text-muted">Pendakian</dt>
                                </div>
                                <div>
                                    <dd data-angka="" className="text-kecil font-extrabold text-primary">
                                        {`${angkaRibuan(ringkas.totalTanjakanM)} m`}
                                    </dd>
                                    <dt className="mt-0.5 text-label text-muted">Tanjakan</dt>
                                </div>
                                <div>
                                    <dd data-angka="" className="text-kecil font-extrabold text-primary">
                                        {angkaRibuan(jumlahSimpanan ?? 0)}
                                    </dd>
                                    <dt className="mt-0.5 text-label text-muted">Tersimpan</dt>
                                </div>
                            </dl>

                            <div className="mt-5">
                                <Button variant="secondary" size="sm" href={profile.url()} className="w-full rounded-full! border-subtle! bg-surface-sunken!">
                                    Profil &amp; pengaturan
                                </Button>
                            </div>
                        </section>

                        <section className="rounded-utama border border-subtle bg-surface p-5">
                            <h2 className="text-kecil font-extrabold text-primary">Progres {ringkas.tahun}</h2>
                            <p className="mt-1.5 text-meta text-secondary">
                                {ringkas.tertinggiM > 0
                                    ? `Rekor tertinggi ↑${angkaRibuan(ringkas.tertinggiM)} m`
                                    : 'Belum ada tanjakan tercatat'}
                            </p>
                            <Tautan
                                href={progress.url()}
                                className="mt-2 inline-flex min-h-11 items-center text-meta font-bold text-brand-ink hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600"
                            >
                                Lihat statistik lengkap
                            </Tautan>
                        </section>
                    </aside>

                    {/* Kolom tengah (Figma W2-01 & W3-01): Feed Aktivitas terakhir */}
                    <div className="min-w-0 space-y-5">
                        {!faseDiKanan ? (
                            <div className="space-y-4">
                                <KartuFase kartu={fase.kartu} />
                                {fase.tripLewat ? (
                                    <div className="rounded-kartu border border-subtle bg-surface p-4 text-kecil text-secondary">
                                        <p>
                                            Rencana <span className="font-bold text-primary">{fase.tripLewat.nama}</span> ({fase.tripLewat.tanggal}) sudah lewat
                                            tanggalnya tanpa dimulai.
                                        </p>
                                        <Tautan
                                            href={fase.tripLewat.url}
                                            className="inline-flex min-h-11 items-center font-bold text-brand-ink underline underline-offset-2 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600"
                                        >
                                            Ubah tanggal atau batalkan
                                        </Tautan>
                                    </div>
                                ) : null}
                            </div>
                        ) : null}

                        {aktivitasTerakhir.length > 0 ? (
                            <section aria-labelledby="judul-aktivitas-terakhir" className="space-y-4">
                                <h2 id="judul-aktivitas-terakhir" className="text-bagian font-extrabold text-primary">
                                    Aktivitas terakhir
                                </h2>

                                <ul className="space-y-5">
                                    {aktivitasTerakhir.map((item) => (
                                        <li key={item.id} className="rounded-utama border border-subtle bg-surface p-5 sm:p-6">
                                            <div className="flex flex-wrap items-start justify-between gap-2">
                                                <div>
                                                    <h3 className="text-judul-kartu font-extrabold text-primary">{item.namaJalur}</h3>
                                                    <p className="mt-0.5 text-label text-muted">
                                                        {item.tanggal} · {item.jenisTrip} · Mobile GPS
                                                    </p>
                                                </div>
                                                <span className="inline-flex items-center gap-1 rounded-full bg-fit-cocok px-3 py-1 text-label font-bold text-fit-cocok-teks">
                                                    <Icon name="check" size={16} />
                                                    <span>Selesai</span>
                                                </span>
                                            </div>

                                            <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
                                                <div>
                                                    <dt className="text-label text-muted">Jarak</dt>
                                                    <dd data-angka="" className="mt-0.5 text-subjudul font-extrabold text-primary">
                                                        {item.jarakKm ?? '-'}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-label text-muted">Tanjakan</dt>
                                                    <dd data-angka="" className="mt-0.5 text-subjudul font-extrabold text-primary">
                                                        {item.tanjakanM ? `↑${item.tanjakanM}` : '-'}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-label text-muted">Waktu bergerak</dt>
                                                    <dd data-angka="" className="mt-0.5 text-subjudul font-extrabold text-primary">
                                                        {item.durasi ?? '-'}
                                                    </dd>
                                                </div>
                                            </dl>

                                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                                <div className="overflow-hidden rounded-kartu bg-surface-sunken">
                                                    <img
                                                        src={fotoGunung(item.slug || item.namaJalur)}
                                                        alt={`${item.namaJalur}, ${item.gunung}`}
                                                        className="h-44 w-full object-cover"
                                                    />
                                                </div>
                                                <div className="flex flex-col justify-between rounded-kartu bg-surface-sunken p-4">
                                                    <p className="text-label font-semibold text-secondary">Profil elevasi terekam</p>
                                                    <div className="my-auto pt-3">
                                                        <GarisProfil titik={keTitikGaris(item.profilElevasi)} label="COCOK" />
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-subtle pt-3">
                                                <p className="text-label text-muted">
                                                    {[item.gunung, item.provinsi, item.mdpl].filter(Boolean).join(' · ')}
                                                </p>
                                                <Tautan
                                                    href={item.urlDetail}
                                                    className="inline-flex min-h-11 items-center text-meta font-bold text-brand-ink hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600"
                                                >
                                                    Lihat detail aktivitas
                                                </Tautan>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ) : null}
                    </div>

                    {/* Kolom kanan (Figma W2-01 & W3-01): Rencana mendatang + Cocok untuk Anda */}
                    <aside
                        aria-label="Rencana mendatang dan rekomendasi"
                        className={kelas('min-w-0 space-y-5 lg:sticky lg:top-[calc(var(--kepala-atas)+var(--pesan-jaringan,0px)+1.5rem)]')}
                    >
                        {faseDiKanan ? <KartuFase kartu={fase.kartu} /> : null}
                        {jalurLain ? <JalurUntukAnda data={jalurLain} /> : null}
                    </aside>
                </div>

                <p className="mt-8 border-t border-subtle pt-4 text-label text-muted">
                    Sistem ini membantu pengambilan keputusan pendakian. Sistem tidak menyatakan bahwa suatu gunung atau jalur aman, dan tidak menggantikan informasi resmi dari pengelola.
                </p>
            </div>
        </div>
    );
}

Dashboard.layout = (page: ReactNode) => <AppLayout>{page}</AppLayout>;

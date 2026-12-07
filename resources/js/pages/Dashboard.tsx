import { usePage } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';
import { JalurUntukAnda } from '@/components/beranda/JalurUntukAnda';
import { KabarDiikuti } from '@/components/beranda/KabarDiikuti';
import { KartuFase } from '@/components/beranda/KartuFase';
import { sapaan } from '@/components/beranda/sapaan';
import { TanggaTanjakan } from '@/components/beranda/TanggaTanjakan';
import { TenggatTerdekat } from '@/components/beranda/TenggatTerdekat';
import type { FaseBeranda, JalurLainData, KabarBerandaData, TanggaData, TenggatBeranda } from '@/components/beranda/types';
import { GarisProfil } from '@/components/trails/GarisProfil';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { ModalPasangMobile } from '@/components/ui/ModalPasangMobile';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tautan } from '@/components/ui/Tautan';
import type { TitikElevasiRingkas } from '@/components/ui/VisualGunung';
import { AppLayout } from '@/layouts/AppLayout';
import { TombolPengingat } from '@/layouts/Pengingat';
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

function keTitikGaris(profil: TitikElevasiRingkas[] | null): Array<[number, number]> | null {
    if (!profil || profil.length < 2) {
        return [
            [0, 0.12],
            [0.28, 0.35],
            [0.62, 0.68],
            [0.88, 0.92],
            [1, 0.65],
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
 * Beranda 3-kolom Strava Web sesuai prototipe Figma (W2-01 & W3-01):
 * - Kolom kiri: Kartu profil terpusat (avatar BS, nama, 3 metrik, tombol Profil & pengaturan)
 *   plus kartu Progres tahun berjalan.
 * - Kolom tengah: Feed Aktivitas terakhir berfoto gunung + panel Profil elevasi terekam
 *   berdampingan (dan kartu fase non-perjalanan bila profil/trip belum dibuat).
 * - Kolom kanan: Kartu rencana trip berikutnya (B2) berfoto gunung di puncak kolom,
 *   lalu daftar Cocok untuk Anda dengan thumbnail foto gunung, Tangga tanjakan, dan GPS Mobile.
 */
export default function Dashboard() {
    const { auth, fase, tenggat, kabar, jalurLain, tangga, jumlahSimpanan, profilRingkas, aktivitasTerakhir = [] } = usePage<Props>().props;
    const [modalPasang, setModalPasang] = useState(false);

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
                <PageHeader akar merek aksi={<TombolPengingat />} title={`${sapaan(new Date())}, ${auth.user?.name ?? ''}`} description={fase.ringkasan} />

                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21.5rem] lg:items-start xl:grid-cols-[16.5rem_minmax(0,1fr)_21.5rem] xl:gap-7">
                    {/* Kolom kiri (Figma W2-01): Kartu profil terpusat + Progres tahun */}
                    <aside aria-label="Ringkasan profil pendaki" className="hidden space-y-5 xl:sticky xl:top-[calc(var(--kepala-atas)+var(--pesan-jaringan,0px)+1.5rem)] xl:block">
                        <section className="rounded-utama border border-subtle bg-surface p-6 text-center">
                            <div className="flex justify-center">
                                <Avatar nama={namaPengguna} foto={auth.user?.foto ?? null} ukuran={64} />
                            </div>
                            <p className="mt-3.5 text-subjudul font-extrabold text-primary">{namaPengguna}</p>
                            <p className="mt-0.5 text-label text-secondary">
                                {[ringkas.level ?? 'Pendaki', ringkas.provinsi].filter(Boolean).join(' · ')}
                            </p>

                            <dl className="mt-5 grid grid-cols-1 gap-2 border-t border-subtle pt-4 text-center min-[360px]:grid-cols-3">
                                <div>
                                    <dd data-angka="" className="text-kecil font-extrabold text-primary">
                                        {angkaRibuan(ringkas.totalPendakian)}
                                    </dd>
                                    <dt className="mt-0.5 text-label text-muted">Pendakian</dt>
                                </div>
                                <div>
                                    <dd data-angka="" className="text-kecil font-extrabold text-primary">
                                        {ringkas.totalTanjakanM > 0 ? `${angkaRibuan(ringkas.totalTanjakanM)} m` : '0 m'}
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

                    {/* Kolom tengah (Figma W2-01): Feed Aktivitas terakhir (foto + profil elevasi terekam) */}
                    <div className="min-w-0 space-y-6">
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
                                            className="inline-flex min-h-11 items-center font-bold text-brand-ink underline underline-offset-2 hover:text-brand-900 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600"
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
                                                    <h3 className="text-bagian font-extrabold text-primary">{item.namaJalur}</h3>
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
                                                        {item.jarakKm ?? 'Belum dicatat'}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-label text-muted">Tanjakan</dt>
                                                    <dd data-angka="" className="mt-0.5 text-subjudul font-extrabold text-primary">
                                                        {item.tanjakanM ? `↑${item.tanjakanM}` : 'Belum dicatat'}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-label text-muted">Waktu bergerak</dt>
                                                    <dd data-angka="" className="mt-0.5 text-subjudul font-extrabold text-primary">
                                                        {item.durasi ?? 'Belum dicatat'}
                                                    </dd>
                                                </div>
                                            </dl>

                                            {/* Panel ganda Figma W2-01: foto gunung di kiri + Profil elevasi terekam di kanan */}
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
                                                        <GarisProfil titik={keTitikGaris(item.profilElevasi) ?? []} label="COCOK" />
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

                        {tenggat ? <TenggatTerdekat tenggat={tenggat} /> : null}
                        {kabar ? <KabarDiikuti kabar={kabar} /> : null}
                    </div>

                    {/* Kolom kanan (Figma W2-01): Trip Mendatang B2 berfoto + Cocok untuk Anda + Tangga */}
                    <aside
                        aria-label="Rencana mendatang dan rekomendasi"
                        className={kelas('min-w-0 space-y-5 lg:sticky lg:top-[calc(var(--kepala-atas)+var(--pesan-jaringan,0px)+1.5rem)]')}
                    >
                        {faseDiKanan ? (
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
                                            className="inline-flex min-h-11 items-center font-bold text-brand-ink underline underline-offset-2 hover:text-brand-900 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600"
                                        >
                                            Ubah tanggal atau batalkan
                                        </Tautan>
                                    </div>
                                ) : null}
                            </div>
                        ) : null}

                        {jalurLain ? <JalurUntukAnda data={jalurLain} /> : null}
                        {tangga ? <TanggaTanjakan tangga={tangga} /> : null}

                        <section className="rounded-utama bg-surface-forest p-5 text-forest">
                            <p className="inline-flex items-center gap-1.5 text-label font-bold text-forest-muted">
                                <Icon name="device-mobile" size={16} />
                                <span>Pendamping jalur</span>
                            </p>
                            <h2 className="mt-2 text-subjudul font-extrabold text-forest">Mulai GPS di ponsel</h2>
                            <p className="mt-1 text-meta text-forest-muted">
                                Pasang Memount ke layar utama ponsel agar paket jalur dan checklist tetap siap saat sinyal hilang.
                            </p>
                            <div className="mt-4">
                                <Button size="sm" onClick={() => setModalPasang(true)} className="w-full rounded-full!">
                                    Pasang Memount Mobile
                                </Button>
                            </div>
                        </section>
                    </aside>
                </div>

                <p className="mt-8 border-t border-subtle pt-4 text-kecil text-secondary">
                    Sistem ini membantu pengambilan keputusan pendakian. Sistem tidak menyatakan bahwa suatu gunung atau jalur aman, dan tidak menggantikan
                    informasi resmi dari pengelola.
                </p>
            </div>

            <ModalPasangMobile terbuka={modalPasang} onTutup={() => setModalPasang(false)} />
        </div>
    );
}

Dashboard.layout = (page: ReactNode) => <AppLayout>{page}</AppLayout>;

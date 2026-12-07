import { usePage } from '@inertiajs/react';
import { useState, type ReactNode } from 'react';
import { JalurUntukAnda } from '@/components/beranda/JalurUntukAnda';
import { KabarDiikuti } from '@/components/beranda/KabarDiikuti';
import { KartuFase } from '@/components/beranda/KartuFase';
import { sapaan } from '@/components/beranda/sapaan';
import { TanggaTanjakan } from '@/components/beranda/TanggaTanjakan';
import { TenggatTerdekat } from '@/components/beranda/TenggatTerdekat';
import type { FaseBeranda, JalurLainData, KabarBerandaData, TanggaData, TenggatBeranda } from '@/components/beranda/types';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { ModalPasangMobile } from '@/components/ui/ModalPasangMobile';
import { PageHeader } from '@/components/ui/PageHeader';
import { Tautan } from '@/components/ui/Tautan';
import { VisualGunung, type TitikElevasiRingkas } from '@/components/ui/VisualGunung';
import { AppLayout } from '@/layouts/AppLayout';
import { TombolPengingat } from '@/layouts/Pengingat';
import { kelas } from '@/lib/kelas';
import { profile, progress } from '@/routes';
import type { PropsBersama } from '@/types';

interface ProfilRingkas {
    level: string | null;
    totalPendakian: number;
    totalTanjakanM: number;
    tertinggiM: number;
    tahun: number;
}

interface AktivitasTerakhirItem {
    id: number;
    namaJalur: string;
    gunung: string;
    provinsi: string;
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

/**
 * Beranda berfase Figma v4 (W2-01/W3-01, pola 3 kolom Strava Web di layar lebar):
 * - Kolom kiri (xl): kartu ringkasan profil pendaki (avatar, pengalaman, statistik pribadi)
 *   plus kartu ringkasan progres tahun berjalan.
 * - Kolom tengah: kartu fase aktif dari server (B0 sampai B4), feed aktivitas terakhir
 *   dengan metrik & profil elevasi, tenggat terdekat, dan kabar gunung diikuti.
 * - Kolom kanan (lg/xl): rekomendasi "Jalur lain untuk Anda", tangga tanjakan, dan akses
 *   cepat pemasangan aplikasi mobile GPS.
 */
export default function Dashboard() {
    const { auth, fase, tenggat, kabar, jalurLain, tangga, jumlahSimpanan, profilRingkas, aktivitasTerakhir = [] } = usePage<Props>().props;
    const [modalPasang, setModalPasang] = useState(false);

    const ringkas = profilRingkas ?? {
        level: null,
        totalPendakian: 0,
        totalTanjakanM: 0,
        tertinggiM: 0,
        tahun: new Date().getFullYear(),
    };

    const namaPengguna = auth.user?.name ?? '';

    return (
        <div className="py-6 lg:py-8">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <PageHeader akar merek aksi={<TombolPengingat />} title={`${sapaan(new Date())}, ${auth.user?.name ?? ''}`} description={fase.ringkasan} />

                <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start xl:grid-cols-[17.5rem_minmax(0,1fr)_21rem] xl:gap-7">
                    {/* Kolom kiri (Figma W2-01): Ringkasan profil & progres pribadi */}
                    <aside aria-label="Ringkasan profil pendaki" className="hidden space-y-5 xl:sticky xl:top-[calc(var(--kepala-atas)+var(--pesan-jaringan,0px)+1.5rem)] xl:block">
                        <section className="rounded-utama border border-subtle bg-surface p-5">
                            <div className="flex items-center gap-3">
                                <Avatar nama={namaPengguna} foto={auth.user?.foto ?? null} ukuran={64} />
                                <div className="min-w-0">
                                    <p className="truncate text-subjudul font-bold text-primary">{namaPengguna}</p>
                                    <p className="text-meta text-secondary">{ringkas.level ?? 'Profil belum dilengkapi'}</p>
                                </div>
                            </div>

                            <dl className="mt-5 grid grid-cols-1 gap-2 border-t border-subtle pt-4 text-center sm:grid-cols-3">
                                <div>
                                    <dt className="text-label text-muted">Pendakian</dt>
                                    <dd data-angka="" className="mt-0.5 whitespace-nowrap text-kecil font-extrabold text-primary">
                                        {angkaRibuan(ringkas.totalPendakian)}
                                    </dd>
                                </div>
                                <div className="border-x border-subtle px-1">
                                    <dt className="text-label text-muted">Tanjakan</dt>
                                    <dd data-angka="" className="mt-0.5 whitespace-nowrap text-kecil font-extrabold text-primary">
                                        {ringkas.totalTanjakanM > 0 ? `${angkaRibuan(ringkas.totalTanjakanM)}\u00A0m` : '0\u00A0m'}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-label text-muted">Simpanan</dt>
                                    <dd data-angka="" className="mt-0.5 whitespace-nowrap text-kecil font-extrabold text-primary">
                                        {angkaRibuan(jumlahSimpanan ?? 0)}
                                    </dd>
                                </div>
                            </dl>

                            <div className="mt-4">
                                <Button variant="secondary" size="sm" href={profile.url()} className="w-full">
                                    Profil &amp; pengaturan
                                </Button>
                            </div>
                        </section>

                        <section className="rounded-utama border border-subtle bg-surface p-5">
                            <div className="flex items-center justify-between gap-2">
                                <h2 className="text-kecil font-bold text-primary">Progres {ringkas.tahun}</h2>
                                <Icon name="chart-line-up" size={20} className="text-brand-ink" />
                            </div>
                            <p className="mt-3 text-label text-muted">Rekor tanjakan tertinggi</p>
                            <p data-angka="" className="mt-0.5 text-judul-kartu text-primary">
                                {ringkas.tertinggiM > 0 ? `↑${angkaRibuan(ringkas.tertinggiM)}\u00A0m` : 'Belum tercatat'}
                            </p>
                            <p className="mt-1 text-meta text-secondary">Pembandingan terhadap catatan Anda sendiri tanpa papan peringkat.</p>
                            <div className="mt-4">
                                <Tautan
                                    href={progress.url()}
                                    className="inline-flex min-h-11 items-center text-kecil font-bold text-brand-ink underline underline-offset-2 hover:text-brand-900 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600"
                                >
                                    Lihat statistik lengkap
                                </Tautan>
                            </div>
                        </section>
                    </aside>

                    {/* Kolom tengah: Fase aktif + Aktivitas terakhir + Tenggat + Kabar */}
                    <div className="min-w-0 space-y-7">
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

                        {aktivitasTerakhir.length > 0 ? (
                            <section aria-labelledby="judul-aktivitas-terakhir" className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h2 id="judul-aktivitas-terakhir" className="text-bagian text-primary">
                                        Aktivitas terakhir
                                    </h2>
                                    <Tautan
                                        href={progress.url()}
                                        className="inline-flex min-h-11 items-center text-kecil font-bold text-brand-ink hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600"
                                    >
                                        Semua riwayat
                                    </Tautan>
                                </div>

                                <ul className="space-y-4">
                                    {aktivitasTerakhir.map((item) => (
                                        <li key={item.id} className="rounded-utama border border-subtle bg-surface p-5">
                                            <div className="flex flex-wrap items-start justify-between gap-2">
                                                <div>
                                                    <p className="text-label font-semibold text-secondary">
                                                        {item.gunung}
                                                        {item.provinsi ? `, ${item.provinsi}` : ''} · {item.tanggal}
                                                    </p>
                                                    <h3 className="mt-0.5 text-subjudul font-bold text-primary">{item.namaJalur}</h3>
                                                </div>
                                                <span className="rounded-full bg-surface-sunken px-3 py-1 text-label font-bold text-secondary">
                                                    {item.jenisTrip}
                                                </span>
                                            </div>

                                            <dl className="mt-4 grid grid-cols-1 gap-3 rounded-kartu bg-surface-sunken p-3.5 sm:grid-cols-3">
                                                <div>
                                                    <dt className="text-label text-muted">Jarak</dt>
                                                    <dd data-angka="" className="mt-0.5 text-kecil font-extrabold text-primary">
                                                        {item.jarakKm ?? 'Belum dicatat'}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-label text-muted">Tanjakan</dt>
                                                    <dd data-angka="" className="mt-0.5 text-kecil font-extrabold text-primary">
                                                        {item.tanjakanM ? `↑${item.tanjakanM}` : 'Belum dicatat'}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-label text-muted">Durasi</dt>
                                                    <dd data-angka="" className="mt-0.5 text-kecil font-extrabold text-primary">
                                                        {item.durasi ?? 'Belum dicatat'}
                                                    </dd>
                                                </div>
                                            </dl>

                                            <div className="mt-4">
                                                <VisualGunung
                                                    rasio="kartu"
                                                    judul={item.namaJalur}
                                                    subjudul={item.gunung}
                                                    profil={item.profilElevasi}
                                                    className="max-h-44"
                                                />
                                            </div>

                                            <div className="mt-3 flex justify-end">
                                                <Button variant="secondary" size="sm" href={item.urlDetail}>
                                                    Lihat detail aktivitas
                                                </Button>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        ) : null}

                        {tenggat ? <TenggatTerdekat tenggat={tenggat} /> : null}
                        {kabar ? <KabarDiikuti kabar={kabar} /> : null}
                    </div>

                    {/* Kolom kanan (Figma W2-01): Cocok untuk Anda + Tangga tanjakan + GPS Mobile */}
                    <aside aria-label="Rekomendasi dan perangkat lapangan" className={kelas('space-y-6 lg:sticky lg:top-[calc(var(--kepala-atas)+var(--pesan-jaringan,0px)+1.5rem)]')}>
                        {jalurLain ? <JalurUntukAnda data={jalurLain} /> : null}
                        {tangga ? <TanggaTanjakan tangga={tangga} /> : null}

                        <section className="rounded-utama border border-subtle bg-surface-inverse p-5 text-inverse">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-700 px-3 py-1 text-label font-bold text-on-brand">
                                <Icon name="pos" size={16} />
                                Pendamping Jalur
                            </span>
                            <h2 className="mt-3 text-subjudul font-bold text-inverse">Mulai GPS &amp; mode lapangan di ponsel</h2>
                            <p className="mt-1.5 text-meta text-inverse/85">
                                Pasang Memount ke layar utama ponsel agar paket jalur, checklist kritis, dan perekaman pos tetap siap saat sinyal hilang.
                            </p>
                            <div className="mt-4">
                                <Button size="sm" onClick={() => setModalPasang(true)} className="w-full">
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

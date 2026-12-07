import { usePage } from '@inertiajs/react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { usePasangPwa } from '@/components/ui/ModalPasangMobile';
import { PublicLayout } from '@/layouts/PublicLayout';
import { dashboard, login } from '@/routes';
import type { PropsBersama } from '@/types';

const langkahPasang = [
    [
        'Pasang langsung dari peramban',
        'Tidak perlu mengunduh berkas besar dari toko aplikasi. Pasang Memount ke layar utama Android, iPhone, maupun Windows/macOS.',
    ],
    [
        'Sinkron otomatis dengan rencana web Anda',
        'Jalur yang disimpan, jadwal trip, dan checklist persiapan dari desktop langsung tersedia di ponsel saat masuk dengan akun yang sama.',
    ],
    [
        'Buka mode lapangan saat di jalur',
        'Tampilan lapangan memakai kontras minimal 7:1, target ketuk 60 px, pelacakan GPS, dan catatan kedatangan pos tanpa perlu sinyal stabil.',
    ],
] as const;

const kemampuan = [
    {
        ikon: 'pos' as const,
        judul: 'Pelacakan GPS & pos',
        keterangan: 'Pantau pos berikutnya, jarak tempuh, durasi bergerak, dan tandai kedatangan di tiap pos.',
    },
    {
        ikon: 'map-trifold' as const,
        judul: 'Peta luring di gunung',
        keterangan: 'Tetap membaca garis rute dan elevasi ketika jaringan seluler menghilang di ketinggian.',
    },
    {
        ikon: 'check' as const,
        judul: 'Kontras tinggi 7:1',
        keterangan: 'Mode lapangan terang untuk terik matahari dan gelap dengan cincin kuning untuk senter malam.',
    },
    {
        ikon: 'backpack' as const,
        judul: 'Checklist & kesiapan',
        keterangan: 'Periksa kembali butir persiapan kritis sebelum meninggalkan basecamp.',
    },
] as const;

/**
 * Halaman publik "Aplikasi Mobile" (Figma W1-05/06/07 dan Konten Pasang Mobile.png):
 * dua kolom antara alur penggunaan di jalur dan kartu pemasangan PWA otomatis + panduan.
 */
export default function AplikasiMobile() {
    const { auth } = usePage<PropsBersama>().props;
    const { bisaPrompt, status, pasangSekarang } = usePasangPwa();

    return (
        <PublicLayout aktif="aplikasi-mobile">
            <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
                <div className="grid items-start gap-8 lg:grid-cols-12">
                    {/* Kolom kiri: penjelasan dan 3 langkah */}
                    <div className="space-y-6 lg:col-span-6">
                        <div>
                            <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3.5 py-1.5 text-meta font-bold text-brand-900">
                                <Icon name="person-simple-hike" size={16} />
                                Pendamping di jalur pendakian
                            </p>
                            <h1 className="mt-4 text-balance text-tampilan text-primary">
                                Bawa Memount ke jalur pendakian.
                            </h1>
                            <p className="mt-3 text-isi text-secondary">
                                Rencanakan jalur dan checklist di layar lebar, lalu bawa seluruh rencana tersebut ke ponsel Anda
                                untuk navigasi pos dan pencatatan aktivitas pendakian.
                            </p>
                        </div>

                        <ol className="space-y-4">
                            {langkahPasang.map(([judul, uraian], idx) => (
                                <li key={judul} className="flex gap-4 rounded-kartu border border-subtle bg-surface p-4">
                                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-700 text-kecil font-extrabold text-on-brand">
                                        {idx + 1}
                                    </span>
                                    <div className="min-w-0">
                                        <h2 className="text-subjudul font-bold text-primary">{judul}</h2>
                                        <p className="mt-1 text-kecil text-secondary">{uraian}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>

                        <div className="flex flex-wrap gap-3">
                            {auth.user ? (
                                <Button href={dashboard.url()}>Buka dasbor</Button>
                            ) : (
                                <Button href={login.url()}>Masuk ke akun</Button>
                            )}
                            <Button variant="secondary" href="/">
                                Kembali ke Beranda
                            </Button>
                        </div>
                    </div>

                    {/* Kolom kanan: kartu pemasangan PWA (Konten Pasang Mobile.png) */}
                    <div className="rounded-utama border border-subtle bg-surface p-6 sm:p-7 lg:col-span-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <p className="text-meta font-bold text-brand-ink">Pemasangan Langsung</p>
                                <h2 className="mt-0.5 text-judul-kartu text-primary">Pasang Memount Mobile</h2>
                            </div>
                            <span className="rounded-full bg-brand-100 px-3 py-1 text-label font-bold text-brand-900">
                                Android · iOS · Desktop
                            </span>
                        </div>

                        <p className="mt-2 text-kecil text-secondary">
                            Memount berjalan sebagai Aplikasi Web Progresif (PWA) ringan yang dapat dipasang langsung dari peramban
                            dan tetap terbuka dari layar utama seperti aplikasi bawaan.
                        </p>

                        <div className="mt-5 grid gap-3 sm:grid-cols-2">
                            {kemampuan.map((item) => (
                                <div key={item.judul} className="rounded-kartu border border-subtle bg-surface-sunken p-4">
                                    <div className="flex items-center gap-2 text-brand-ink">
                                        <Icon name={item.ikon} size={20} />
                                        <h3 className="text-kecil font-bold text-primary">{item.judul}</h3>
                                    </div>
                                    <p className="mt-1.5 text-meta text-secondary">{item.keterangan}</p>
                                </div>
                            ))}
                        </div>

                        <div aria-live="polite" className="mt-5 empty:hidden">
                            {status === 'memasang' ? (
                                <Alert variant="info" title="Aplikasi Memount sedang dipasang">
                                    Konfirmasi jendela peramban untuk menambahkan Memount ke layar utama perangkat Anda.
                                </Alert>
                            ) : null}

                            {status === 'terpasang' ? (
                                <Alert variant="success" title="Memount sudah terpasang di perangkat ini">
                                    Buka ikon Memount dari layar utama saat berangkat untuk mode lapangan penuh.
                                </Alert>
                            ) : null}

                            {status === 'panduan' ? (
                                <div className="rounded-kartu border border-subtle bg-surface-sunken p-4">
                                    <p className="text-kecil font-bold text-primary">Langkah pasang di peramban Anda</p>
                                    <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-meta text-secondary">
                                        <li>
                                            <strong className="text-primary">Android Chrome / Edge:</strong> ketuk menu tiga titik di kanan atas,
                                            pilih <strong className="text-primary">Tambahkan ke layar utama</strong>.
                                        </li>
                                        <li>
                                            <strong className="text-primary">iOS Safari:</strong> ketuk ikon <strong className="text-primary">Bagikan</strong>,
                                            lalu pilih <strong className="text-primary">Tambah ke Layar Utama</strong>.
                                        </li>
                                        <li>
                                            <strong className="text-primary">Windows / macOS Chrome atau Edge:</strong> klik ikon pasang di kanan
                                            bilah alamat.
                                        </li>
                                    </ol>
                                </div>
                            ) : null}
                        </div>

                        <div className="mt-6">
                            <Button onClick={pasangSekarang} className="w-full">
                                <Icon name="arrow-down" size={16} />
                                {status === 'terpasang'
                                    ? 'Sudah terpasang di perangkat ini'
                                    : bisaPrompt
                                      ? 'Pasang Aplikasi Sekarang (Otomatis)'
                                      : 'Pasang Aplikasi Sekarang (Panduan Peramban)'}
                            </Button>
                            <p className="mt-2.5 text-center text-label text-muted">
                                Tanpa iklan, tanpa pelacak pihak ketiga, dan tetap mengikuti tema Terang atau Gelap AAA pilihan Anda.
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}

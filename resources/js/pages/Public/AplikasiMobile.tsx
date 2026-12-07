import { usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Mark } from '@/components/brand/Mark';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { usePasangPwa } from '@/components/ui/ModalPasangMobile';
import { PublicLayout } from '@/layouts/PublicLayout';
import { kelas } from '@/lib/kelas';
import { dashboard, login } from '@/routes';
import type { PropsBersama } from '@/types';

const langkahPasang = [
    [
        'Klik Pasang Sekarang',
        'Jendela pemasangan langsung aktif di peramban yang mendukung tanpa perlu pindai barcode.',
    ],
    [
        'Tambahkan ke Layar Utama',
        'Pasang langsung sebagai Aplikasi Web Progresif (PWA) ringan tanpa perlu toko aplikasi.',
    ],
    [
        'Mulai rekam jalur di gunung',
        'Riwayat, kedatangan pos, dan grafik elevasi otomatis tersinkron ke akun Web Memount Anda.',
    ],
] as const;

const daftarFiturRingkas = [
    'Pelacakan GPS & rekam jalur',
    'Peta satelit luring tanpa sinyal',
    'Penanda pos & jeda pendakian',
    'Mode Gelap AAA & info darurat 112/115',
] as const;

/**
 * Halaman publik "Aplikasi Mobile" sesuai prototipe Figma (W1-05 & Konten Pasang Mobile.png):
 * kiri: judul tegas + 3 langkah bernomor melingkar tanpa kotak berlebih + 2 tombol pil;
 * kanan: kartu pemasangan dengan ikon merek kotak hijau gelap, kotak fitur 2x2 sunken,
 * tombol pasang otomatis penuh, serta 2 panduan platform interaktif jujur (Android & iOS).
 */
export default function AplikasiMobile() {
    const { auth } = usePage<PropsBersama>().props;
    const { bisaPrompt, status, pasangSekarang } = usePasangPwa();
    const [panduanPlatform, setPanduanPlatform] = useState<'android' | 'ios' | null>(null);

    return (
        <PublicLayout aktif="aplikasi-mobile">
            <section className="mx-auto max-w-[1240px] px-4 py-12 sm:px-6 lg:py-20">
                <div className="grid items-center gap-12 lg:grid-cols-12">
                    {/* Kolom kiri: 3 langkah bersih sesuai Figma W1-05 */}
                    <div className="space-y-6 lg:col-span-6">
                        <div>
                            <h1 className="text-balance text-[2.5rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-primary sm:text-[3rem]">
                                Bawa Memount ke jalur pendakian.
                            </h1>
                            <p className="mt-3 max-w-lg text-isi text-secondary">
                                Pelacakan GPS, peta luring tanpa sinyal, penanda pos, dan catatan persiapan aktif di aplikasi mobile Memount.
                            </p>
                        </div>

                        <ol className="space-y-4 pt-1">
                            {langkahPasang.map(([judul, uraian], idx) => (
                                <li key={judul} className="flex items-start gap-4">
                                    <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-meta font-extrabold text-brand-900">
                                        {idx + 1}
                                    </span>
                                    <div className="min-w-0">
                                        <h2 className="text-kecil font-extrabold text-primary">{judul}</h2>
                                        <p className="mt-0.5 text-meta text-secondary">{uraian}</p>
                                    </div>
                                </li>
                            ))}
                        </ol>

                        <div className="flex flex-wrap gap-3 pt-2">
                            {auth.user ? (
                                <Button href={dashboard.url()} className="rounded-full! px-6!">
                                    Buka dasbor
                                </Button>
                            ) : (
                                <Button href={login.url()} className="rounded-full! px-6!">
                                    Masuk di Web
                                </Button>
                            )}
                            <Button variant="secondary" href="/" className="rounded-full! px-6!">
                                Kembali ke Beranda
                            </Button>
                        </div>
                    </div>

                    {/* Kolom kanan: kartu pemasangan PWA sesuai Konten Pasang Mobile.png */}
                    <div className="rounded-utama border border-subtle bg-surface p-7 sm:p-8 lg:col-span-6">
                        <div className="flex items-center gap-3.5">
                            <Mark lencana className="size-12" />
                            <div className="min-w-0">
                                <h2 className="text-judul-kartu font-extrabold text-primary">Pasang Memount Mobile</h2>
                                <p className="text-meta text-secondary">Pasang otomatis langsung · Tanpa pindai barcode</p>
                            </div>
                        </div>

                        <p className="mt-5 text-kecil text-secondary">
                            Web desktop digunakan untuk meninjau jalur dan riwayat. Untuk merekam GPS serta membuka peta
                            luring saat mendaki, pasang langsung aplikasi Memount di sini:
                        </p>

                        <ul className="mt-5 grid gap-x-4 gap-y-2.5 rounded-kartu bg-surface-sunken p-4 sm:grid-cols-2">
                            {daftarFiturRingkas.map((teks) => (
                                <li key={teks} className="flex items-center gap-2 text-meta font-semibold text-primary">
                                    <Icon name="check" size={16} className="text-brand-ink" />
                                    <span>{teks}</span>
                                </li>
                            ))}
                        </ul>

                        <div aria-live="polite" className="mt-4 space-y-3 empty:hidden">
                            {status === 'memasang' ? (
                                <Alert variant="info" title="Aplikasi Memount sedang dipasang">
                                    Konfirmasi jendela peramban untuk menambahkan ikon Memount ke layar utama perangkat Anda.
                                </Alert>
                            ) : null}

                            {status === 'terpasang' ? (
                                <Alert variant="success" title="Memount sudah terpasang di perangkat ini">
                                    Buka ikon Memount dari layar utama saat berangkat untuk mode lapangan kontras tinggi 7:1.
                                </Alert>
                            ) : null}

                            {status === 'panduan' || panduanPlatform !== null ? (
                                <div className="rounded-kartu border border-subtle bg-surface-sunken p-4">
                                    <p className="text-kecil font-bold text-primary">
                                        {panduanPlatform === 'ios'
                                            ? 'Langkah pasang di iOS Safari'
                                            : panduanPlatform === 'android'
                                              ? 'Langkah pasang di Android Chrome / Edge'
                                              : 'Langkah pasang cepat dari peramban'}
                                    </p>
                                    <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-meta text-secondary">
                                        {panduanPlatform !== 'ios' ? (
                                            <li>
                                                <strong className="text-primary">Android (Chrome / Edge):</strong> ketuk menu tiga titik di kanan atas, lalu pilih{' '}
                                                <strong className="text-primary">Tambahkan ke layar utama</strong> atau <strong className="text-primary">Instal aplikasi</strong>.
                                            </li>
                                        ) : null}
                                        {panduanPlatform !== 'android' ? (
                                            <li>
                                                <strong className="text-primary">iPhone / iPad (Safari):</strong> ketuk tombol <strong className="text-primary">Bagikan</strong> di bilah bawah, lalu pilih{' '}
                                                <strong className="text-primary">Tambah ke Layar Utama</strong>.
                                            </li>
                                        ) : null}
                                        {panduanPlatform === null ? (
                                            <li>
                                                <strong className="text-primary">Windows / macOS (Chrome / Edge):</strong> klik ikon pasang di sisi kanan bilah alamat.
                                            </li>
                                        ) : null}
                                    </ol>
                                </div>
                            ) : null}
                        </div>

                        <div className="mt-5 space-y-3">
                            <Button onClick={pasangSekarang} className="w-full rounded-full!">
                                <Icon name="download-simple" size={16} />
                                {status === 'terpasang'
                                    ? 'Sudah terpasang di perangkat ini'
                                    : bisaPrompt
                                      ? 'Pasang Aplikasi Sekarang (Otomatis)'
                                      : 'Pasang Aplikasi Sekarang (Otomatis)'}
                            </Button>

                            <div className="grid grid-cols-2 gap-3">
                                <button
                                    type="button"
                                    aria-pressed={panduanPlatform === 'android'}
                                    onClick={() => setPanduanPlatform((p) => (p === 'android' ? null : 'android'))}
                                    className={kelas(
                                        'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 text-meta font-semibold transition-colors',
                                        panduanPlatform === 'android'
                                            ? 'border-brand-700 bg-brand-50 text-brand-900'
                                            : 'border-control bg-surface text-primary hover:bg-surface-sunken',
                                    )}
                                >
                                    <Icon name="device-mobile" size={16} />
                                    <span>Android · Chrome</span>
                                </button>
                                <button
                                    type="button"
                                    aria-pressed={panduanPlatform === 'ios'}
                                    onClick={() => setPanduanPlatform((p) => (p === 'ios' ? null : 'ios'))}
                                    className={kelas(
                                        'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 text-meta font-semibold transition-colors',
                                        panduanPlatform === 'ios'
                                            ? 'border-brand-700 bg-brand-50 text-brand-900'
                                            : 'border-control bg-surface text-primary hover:bg-surface-sunken',
                                    )}
                                >
                                    <Icon name="device-mobile" size={16} />
                                    <span>iOS · Safari</span>
                                </button>
                            </div>

                            <div className="pt-1 text-center">
                                <a href="/mobile" className="inline-flex min-h-11 items-center gap-1.5 text-meta font-bold text-brand-ink hover:underline">
                                    <span>Buka langsung Aplikasi Mobile PWA (/mobile)</span>
                                    <Icon name="caret-right" size={16} />
                                </a>
                            </div>

                            <p className="flex items-center justify-center gap-1.5 pt-1 text-center text-label text-muted">
                                <Icon name="shield-check" size={16} />
                                <span>Gratis · PWA langsung dari peramban · Sinkron otomatis dengan akun Web Memount</span>
                            </p>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}

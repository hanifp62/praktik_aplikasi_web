import { usePage } from '@inertiajs/react';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { PublicLayout } from '@/layouts/PublicLayout';
import { dashboard, login } from '@/routes';
import type { PropsBersama } from '@/types';

interface DataResmiProps extends PropsBersama {
    kataBelumDinilai: string;
}

const urutanOtoritas = [
    ['1. Balai pengelola kawasan (TN / Tahura / Perhutani)', 'Sumber otoritatif untuk status Buka, Dibatasi, Tutup, kuota, dan syarat booking perizinan resmi.'],
    ['2. BMKG dan PVMBG (Badan Geologi)', 'Prakiraan cuaca wilayah administrasi sekitar gunung dari BMKG serta tingkat aktivitas gunung api dari PVMBG, disimpan terpisah dari status akses.'],
    ['3. Kurator Memount', 'Memverifikasi bukti surat resmi, meninjau laporan kesalahan data, dan menurunkan status Buka yang melewati ambang kesegaran menjadi Belum diketahui.'],
    ['4. Laporan kondisi komunitas (termoderasi)', 'Catatan lapangan dari pendaki lain mengenai jalur, sumber air, atau jembatan; selalu dibedakan dengan garis biru putus-putus.'],
] as const;

/**
 * Halaman publik "Data resmi" (Figma W4-04): menjelaskan secara terbuka pemisahan antara
 * Route Fit tanpa persen, status resmi balai/BMKG/PVMBG, dan laporan komunitas.
 */
export default function DataResmi() {
    const { auth, kataBelumDinilai } = usePage<DataResmiProps>().props;

    return (
        <PublicLayout aktif="data-resmi">
            <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
                <div className="max-w-2xl">
                    <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3.5 py-1.5 text-meta font-bold text-brand-900">
                        <Icon name="check" size={16} />
                        Standar transparansi Memount
                    </p>
                    <h1 className="mt-4 text-balance text-tampilan text-primary">
                        Data resmi, terpisah dari opini.
                    </h1>
                    <p className="mt-3 text-isi text-secondary">
                        Di dunia pendakian, mencampur data resmi pengelola dengan kabar komunitas adalah sumber salah keputusan.
                        Memount memisahkan keduanya sejak dari struktur data sampai warna dan gaya garis antarmukanya.
                    </p>
                </div>

                {/* Tiga kartu prinsip utama (Figma W4-04) */}
                <div className="mt-8 grid gap-4 md:grid-cols-3">
                    <article className="rounded-utama border border-subtle bg-surface p-6">
                        <span className="inline-flex size-10 items-center justify-center rounded-control bg-brand-100 text-brand-900">
                            <Icon name="check" size={20} />
                        </span>
                        <h2 className="mt-4 text-bagian text-primary">Route Fit tanpa skor persen</h2>
                        <p className="mt-2 text-kecil text-secondary">
                            Memount menilai kecocokan jalur terhadap profil pengalaman Anda menggunakan tiga label jujur: Cocok,
                            Perlu persiapan, dan Kurang cocok, ditambah {kataBelumDinilai} bila profil atau data belum lengkap. Tidak ada
                            angka persen buatan.
                        </p>
                    </article>

                    <article className="rounded-utama border border-subtle bg-surface p-6">
                        <span className="inline-flex size-10 items-center justify-center rounded-control bg-brand-100 text-brand-900">
                            <Icon name="clock" size={20} />
                        </span>
                        <h2 className="mt-4 text-bagian text-primary">Status balai &amp; cuaca BMKG</h2>
                        <p className="mt-2 text-kecil text-secondary">
                            Status jalur selalu menyebut sumber resmi dan tanggal verifikasinya. Status Buka bukan jaminan
                            keselamatan, dan prakiraan BMKG merujuk wilayah administrasi sekitar jalur, bukan titik puncak.
                        </p>
                    </article>

                    <article className="rounded-utama border-2 border-dashed border-community-500 bg-community-50 p-6">
                        <span className="inline-flex size-10 items-center justify-center rounded-control bg-surface text-community-900">
                            <Icon name="warning" size={20} />
                        </span>
                        <h2 className="mt-4 text-bagian text-community-900">Laporan komunitas terpisah</h2>
                        <p className="mt-2 text-kecil text-community-900">
                            Kabar lapangan dari pendaki lain membantu membaca kondisi medan terbaru seperti jalur licin atau debit
                            sumber air, tetapi selalu ditandai kartu biru bergaris putus-putus dan tidak pernah menimpa status resmi.
                        </p>
                    </article>
                </div>

                {/* Urutan otoritas sumber */}
                <div className="mt-10 rounded-utama border border-subtle bg-surface p-6">
                    <h2 className="text-bagian text-primary">Urutan otoritas sumber di halaman jalur</h2>
                    <p className="mt-1 text-kecil text-secondary">
                        Setiap keterangan di Memount selalu diurutkan dari otoritas resmi paling tinggi ke interpretasi sistem di bagian akhir.
                    </p>
                    <ol className="mt-5 divide-y divide-subtle">
                        {urutanOtoritas.map(([judul, uraian]) => (
                            <li key={judul} className="py-4 first:pt-0 last:pb-0">
                                <p className="text-subjudul font-bold text-primary">{judul}</p>
                                <p className="mt-1 text-kecil text-secondary">{uraian}</p>
                            </li>
                        ))}
                    </ol>
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                    <Button href="/jelajah">Jelajah jalur sekarang</Button>
                    {auth.user ? (
                        <Button variant="secondary" href={dashboard.url()}>
                            Kembali ke dasbor
                        </Button>
                    ) : (
                        <Button variant="secondary" href={login.url()}>
                            Masuk ke akun
                        </Button>
                    )}
                </div>
            </section>
        </PublicLayout>
    );
}

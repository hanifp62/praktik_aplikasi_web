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
 * Halaman publik "Data resmi" sesuai prototipe Figma (W4-04):
 * satu kartu putih terbagi 2 kolom (Route Fit tanpa skor persen | Status balai & cuaca BMKG)
 * berdampingan dengan kartu biru bergaris putus-putus (Laporan komunitas terpisah).
 */
export default function DataResmi() {
    const { auth, kataBelumDinilai } = usePage<DataResmiProps>().props;

    return (
        <PublicLayout aktif="data-resmi">
            <section className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 lg:py-14">
                <div className="max-w-2xl">
                    <h1 className="text-balance text-[2.25rem] font-extrabold leading-tight tracking-[-0.025em] text-primary sm:text-[2.625rem]">
                        Data resmi, terpisah dari opini.
                    </h1>
                    <p className="mt-2.5 text-isi text-secondary">
                        Tiga prinsip yang menjaga informasi jalur Memount tetap jujur dan mudah diverifikasi.
                    </p>
                </div>

                {/* Tata letak 8 + 4 kolom sesuai prototipe Figma W4-04 */}
                <div className="mt-8 grid items-stretch gap-5 lg:grid-cols-12">
                    <div className="grid divide-y divide-subtle rounded-utama border border-subtle bg-surface md:grid-cols-2 md:divide-x md:divide-y-0 lg:col-span-8">
                        <article className="p-7 sm:p-8">
                            <span className="inline-flex size-11 items-center justify-center rounded-full bg-brand-50 text-brand-ink">
                                <Icon name="shield-check" size={20} />
                            </span>
                            <h2 className="mt-5 text-bagian font-extrabold text-primary">Route Fit tanpa skor persen</h2>
                            <p className="mt-2 text-kecil text-secondary">
                                Tiga label jelas (Cocok, Perlu persiapan, Kurang cocok) ditambah {kataBelumDinilai} bila profil
                                atau data belum lengkap, disertai alasan faktor fisik dan teknis tanpa angka persen buatan.
                            </p>
                        </article>

                        <article className="p-7 sm:p-8">
                            <span className="inline-flex size-11 items-center justify-center rounded-full bg-brand-50 text-brand-ink">
                                <Icon name="cloud" size={20} />
                            </span>
                            <h2 className="mt-5 text-bagian font-extrabold text-primary">Status balai &amp; cuaca BMKG</h2>
                            <p className="mt-2 text-kecil text-secondary">
                                Setiap status menyertakan sumber pengelola dan stempel waktu verifikasi. Status Buka bukan
                                jaminan keselamatan, dan prakiraan BMKG merujuk wilayah administrasi sekitar jalur.
                            </p>
                        </article>
                    </div>

                    <article className="rounded-utama border-2 border-dashed border-community-500 bg-community-50 p-7 sm:p-8 lg:col-span-4">
                        <span className="inline-flex size-11 items-center justify-center rounded-full bg-surface text-community-900">
                            <Icon name="user" size={20} />
                        </span>
                        <h2 className="mt-5 text-bagian font-extrabold text-community-900">Laporan komunitas terpisah</h2>
                        <p className="mt-2 text-kecil text-community-900">
                            Selalu ditandai warna biru dan garis putus-putus. Catatan pendaki lain membantu membaca kondisi
                            medan terkini tetapi tidak pernah menimpa status resmi pengelola balai.
                        </p>
                    </article>
                </div>

                <div className="mt-7 flex flex-wrap gap-3">
                    <Button href="/jelajah" className="rounded-full! px-6!">
                        Jelajah jalur sekarang
                    </Button>
                    {auth.user ? (
                        <Button variant="secondary" href={dashboard.url()} className="rounded-full! px-6!">
                            Kembali ke dasbor
                        </Button>
                    ) : (
                        <Button variant="secondary" href={login.url()} className="rounded-full! px-6!">
                            Masuk ke akun
                        </Button>
                    )}
                </div>

                {/* Urutan otoritas sumber */}
                <div className="mt-10 rounded-utama border border-subtle bg-surface p-6 sm:p-7">
                    <h2 className="text-bagian font-extrabold text-primary">Urutan otoritas sumber di halaman jalur</h2>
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
            </section>
        </PublicLayout>
    );
}

import { Link, router, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Tautan } from '@/components/ui/Tautan';
import { ThemePicker } from '@/components/ui/ThemePicker';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { PublicLayout } from '@/layouts/PublicLayout';
import { kelas } from '@/lib/kelas';
import { fotoGunung, MEDIA_STATIS } from '@/lib/mediaGunung';
import { dashboard, login, register } from '@/routes';
import type { PropsBersama } from '@/types';

interface ContohJalur {
    slug: string;
    nama: string;
    gunung: string;
    provinsi: string;
    mdpl: string | null;
    jarakKm: string | null;
    tanjakanM: string | null;
    durasi: string | null;
    gaya: string;
    teknis?: string | null;
    jumlahPos: number;
    foto?: string | null;
    url: string;
}

type WelcomeProps = PropsBersama & {
    contohJalur: ContohJalur[];
    jalurPilihan?: ContohJalur[];
    totalJalur?: number;
};

/**
 * Halaman depan publik Memount sesuai prototipe Figma (W1-01):
 * hero asimetris berfoto Gunung Prau dengan 3 kartu kepercayaan ringkas,
 * bilah pencarian horizontal 4 bidang, blok promosi gelap aplikasi mobile,
 * dan 4 kartu jalur pilihan Indonesia bergambar.
 */
export default function Welcome() {
    const { auth, contohJalur, jalurPilihan } = usePage<WelcomeProps>().props;
    const [kataKunci, setKataKunci] = useState('');
    const [gaya, setGaya] = useState('');
    const [kecocokan, setKecocokan] = useState('');
    const [lapisan, setLapisan] = useState<'satelit' | 'topografi'>('satelit');
    const [modalPasang, setModalPasang] = useState(false);
    const [mencari, setMencari] = useState(false);

    const daftarPilihan = jalurPilihan && jalurPilihan.length > 0 ? jalurPilihan : contohJalur;

    const kirimPencarian = (e: FormEvent) => {
        e.preventDefault();
        const params: Record<string, string> = {};
        if (kataKunci.trim() !== '') params.q = kataKunci.trim();
        if (gaya !== '') params.gaya = gaya;
        if (kecocokan !== '') params.kecocokan = kecocokan;
        params.lapisan = lapisan;
        setMencari(true);
        router.get('/jelajah', params, { onFinish: () => setMencari(false) });
    };

    return (
        <PublicLayout aktif="beranda" modalTerbuka={modalPasang} onUbahModal={setModalPasang} kaki={<ThemePicker compact />}>
            <div className="mx-auto max-w-[1360px] space-y-6 px-4 py-7 sm:px-6 lg:py-9">
                {/* 1. Hero asimetris sesuai Figma W1-01 */}
                <section aria-labelledby="judul-utama" className="grid items-center gap-8 lg:grid-cols-12">
                    <div className="space-y-5 lg:col-span-5">
                        <p className="inline-flex items-center gap-2 rounded-full bg-brand-100 px-3.5 py-1.5 text-label font-extrabold uppercase tracking-wider text-brand-900">
                            <span aria-hidden="true" className="size-2 rounded-full bg-brand-700" />
                            <span>Web pratinjau · Rekam GPS di ponsel</span>
                        </p>

                        <h1
                            id="judul-utama"
                            className="text-balance text-[2.5rem] font-extrabold leading-[1.06] tracking-[-0.03em] text-primary sm:text-[3.125rem]"
                        >
                            Pilih jalur gunung yang paling tepat.
                        </h1>

                        <p className="max-w-lg text-isi text-secondary">
                            Temukan rute gunung Indonesia sesuai pengalaman Anda, lengkap dengan penilaian Route Fit,
                            status resmi balai, dan prakiraan cuaca wilayah BMKG.
                        </p>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                            {auth.user ? (
                                <>
                                    <Button href={dashboard.url()} className="rounded-full! px-6!">
                                        Buka dasbor
                                    </Button>
                                    <Button variant="secondary" href="/jelajah" className="rounded-full! px-6!">
                                        Jelajah jalur
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <Button href="/jelajah" className="rounded-full! px-6!">
                                        Jelajah jalur
                                    </Button>
                                    <Button
                                        variant="secondary"
                                        onClick={() => setModalPasang(true)}
                                        className="rounded-full! px-5!"
                                    >
                                        <Icon name="device-mobile" size={16} />
                                        Pasang di Ponsel
                                    </Button>
                                </>
                            )}
                        </div>

                        {/* 3 kartu kepercayaan ringkas persis prototipe W1-01 */}
                        <div className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-3">
                            <div className="flex items-center gap-3 rounded-kartu border border-subtle bg-surface px-3.5 py-3">
                                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-ink">
                                    <Icon name="shield-check" size={16} />
                                </span>
                                <div className="min-w-0">
                                    <p className="text-meta font-bold text-primary">Route Fit</p>
                                    <p className="text-label text-muted">Tanpa persen</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 rounded-kartu border border-subtle bg-surface px-3.5 py-3">
                                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-community-50 text-community-900">
                                    <Icon name="cloud" size={16} />
                                </span>
                                <div className="min-w-0">
                                    <p className="text-meta font-bold text-primary">BMKG</p>
                                    <p className="text-label text-muted">Cuaca wilayah</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 rounded-kartu border border-subtle bg-surface px-3.5 py-3">
                                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-warn-50 text-warn-900">
                                    <Icon name="map-trifold" size={16} />
                                </span>
                                <div className="min-w-0">
                                    <p className="text-meta font-bold text-primary">Luring</p>
                                    <p className="text-label text-muted">Peta satelit</p>
                                </div>
                            </div>
                        </div>

                        {!auth.user ? (
                            <p className="text-meta text-secondary">
                                Sudah punya akun?{' '}
                                <Tautan href={login.url()} className={kelas('font-bold text-brand-ink hover:underline', fokusTerlihat)}>
                                    Masuk
                                </Tautan>{' '}
                                atau{' '}
                                <Tautan href={register.url()} className={kelas('font-bold text-brand-ink hover:underline', fokusTerlihat)}>
                                    buat akun gratis
                                </Tautan>
                                .
                            </p>
                        ) : null}
                    </div>

                    {/* Foto hero Gunung Prau dengan lencana mengambang bawah kiri dan tombol peta bawah kanan */}
                    <div className="lg:col-span-7">
                        <div className="relative overflow-hidden rounded-utama border border-subtle bg-surface-forest">
                            <img
                                src={MEDIA_STATIS.heroPrau}
                                alt="Punggungan Gunung Prau via Wates di atas lautan awan saat matahari terbit"
                                fetchPriority="high"
                                decoding="async"
                                className="h-72 w-full object-cover sm:h-96 lg:h-[420px]"
                            />
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-surface-forest/90 via-surface-forest/40 to-transparent"
                            />

                            <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-3">
                                <div className="inline-flex min-h-11 items-center gap-2.5 rounded-full bg-surface-forest/90 px-4 py-2 text-meta font-semibold text-forest backdrop-blur-xs">
                                    <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-status-buka" />
                                    <span>Gunung Prau via Wates · 2.590 mdpl · Jawa Tengah</span>
                                </div>

                                <Tautan
                                    href="/jelajah?lapisan=satelit"
                                    className={kelas(
                                        'inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-4 py-2 text-meta font-bold text-primary shadow-overlay transition-colors hover:bg-surface-sunken',
                                        fokusTerlihat,
                                        umpanTekan,
                                    )}
                                >
                                    <Icon name="map-trifold" size={16} />
                                    <span>Lihat peta satelit</span>
                                </Tautan>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 2. Bilah pencarian horizontal 4 bidang ala prototipe Figma */}
                <section aria-label="Pencarian cepat jalur gunung">
                    <form
                        onSubmit={kirimPencarian}
                        className="grid items-center gap-3 rounded-utama border border-subtle bg-surface p-3 sm:p-4 lg:grid-cols-[1.35fr_1fr_1fr_1fr_auto] lg:divide-x lg:divide-subtle"
                    >
                        <div className="flex items-center gap-3 px-2 py-1">
                            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-ink">
                                <Icon name="map-pin" size={16} />
                            </span>
                            <div className="min-w-0 flex-1">
                                <label htmlFor="cari-gunung" className="block text-meta font-bold text-primary">
                                    Mau ke mana?
                                </label>
                                <input
                                    id="cari-gunung"
                                    type="search"
                                    value={kataKunci}
                                    onChange={(e) => setKataKunci(e.target.value)}
                                    placeholder="Andong, Prau, Papandayan, Gede"
                                    className="mt-0.5 min-h-11 w-full border-0 bg-transparent p-0 text-meta text-secondary placeholder:text-muted focus:ring-0"
                                />
                            </div>
                        </div>

                        <div className="flex items-center gap-3 px-2 py-1 lg:pl-4">
                            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-ink">
                                <Icon name="compass" size={16} />
                            </span>
                            <div className="min-w-0 flex-1">
                                <label htmlFor="pilih-gaya" className="block text-meta font-bold text-primary">
                                    Gaya pendakian
                                </label>
                                <select
                                    id="pilih-gaya"
                                    value={gaya}
                                    onChange={(e) => setGaya(e.target.value)}
                                    className="mt-0.5 min-h-11 w-full truncate border-0 bg-transparent py-0 pl-0 pr-6 text-meta text-secondary focus:ring-0"
                                >
                                    <option value="">Tektok atau Camping</option>
                                    <option value="TEKTOK">Tektok (1 hari)</option>
                                    <option value="CAMPING">Camping (menginap)</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 px-2 py-1 lg:pl-4">
                            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-ink">
                                <Icon name="shield-check" size={16} />
                            </span>
                            <div className="min-w-0 flex-1">
                                <label htmlFor="pilih-kecocokan" className="block text-meta font-bold text-primary">
                                    Kecocokan rute
                                </label>
                                <select
                                    id="pilih-kecocokan"
                                    value={kecocokan}
                                    onChange={(e) => setKecocokan(e.target.value)}
                                    className="mt-0.5 min-h-11 w-full truncate border-0 bg-transparent py-0 pl-0 pr-6 text-meta text-secondary focus:ring-0"
                                >
                                    <option value="">Sesuai profil Anda</option>
                                    <option value="COCOK">Cocok untuk saya</option>
                                    <option value="PERLU_PERSIAPAN">Perlu persiapan</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 px-2 py-1 lg:pl-4">
                            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-ink">
                                <Icon name="stack" size={16} />
                            </span>
                            <div className="min-w-0 flex-1">
                                <label htmlFor="pilih-lapisan" className="block text-meta font-bold text-primary">
                                    Lapisan peta
                                </label>
                                <select
                                    id="pilih-lapisan"
                                    value={lapisan}
                                    onChange={(e) => setLapisan(e.target.value as 'satelit' | 'topografi')}
                                    className="mt-0.5 min-h-11 w-full border-0 bg-transparent p-0 text-meta text-secondary focus:ring-0"
                                >
                                    <option value="satelit">Satelit &amp; Topografi</option>
                                    <option value="topografi">Topografi kontur</option>
                                </select>
                            </div>
                        </div>

                        <div className="lg:pl-4">
                            <Button type="submit" processing={mencari} className="w-full rounded-tombol! px-6! lg:w-auto">
                                <Icon name="magnifying-glass" size={16} />
                                Cari Jalur
                            </Button>
                        </div>
                    </form>
                </section>

                {/* 3. Kartu promosi mobile hutan gelap (kiri) + 4 kartu jalur pilihan Indonesia (kanan) */}
                <section aria-labelledby="judul-pilihan" className="grid items-stretch gap-6 pt-1 lg:grid-cols-12">
                    <aside
                        aria-label="Promosi aplikasi ponsel Memount"
                        className="relative flex flex-col justify-between overflow-hidden rounded-utama bg-surface-forest p-6 text-forest lg:col-span-3"
                    >
                        <img
                            src={MEDIA_STATIS.hutanGelap}
                            alt=""
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
                        />
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-surface-forest/70 via-surface-forest/80 to-surface-forest/95"
                        />

                        <div className="relative z-10 space-y-3">
                            <p className="inline-flex items-center gap-1.5 rounded-full bg-surface-forest/90 px-3 py-1.5 text-label font-extrabold uppercase tracking-wider text-forest-muted ring-1 ring-forest/20">
                                <Icon name="device-mobile" size={16} />
                                <span>Khusus aplikasi ponsel</span>
                            </p>
                            <h2 className="text-judul-kartu font-extrabold leading-tight text-forest">
                                Lacak GPS &amp; peta luring di gunung
                            </h2>
                            <p className="text-kecil text-forest-muted">
                                Web desktop untuk riset dan persiapan jalur. Rekam jalur GPS langsung serta unduh peta tanpa sinyal di aplikasi ponsel.
                            </p>
                        </div>

                        <div className="relative z-10 mt-6 flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setModalPasang(true)}
                                className={kelas(
                                    'inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-5 py-2.5 text-kecil font-bold text-primary shadow-overlay transition-colors hover:bg-surface-sunken',
                                    fokusTerlihat,
                                    umpanTekan,
                                )}
                            >
                                <Icon name="download-simple" size={16} />
                                <span>Pasang Sekarang</span>
                            </button>
                            <span className="text-label font-semibold text-forest-muted">Android &amp; iOS</span>
                        </div>
                    </aside>

                    <div className="flex flex-col lg:col-span-9">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 id="judul-pilihan" className="text-bagian font-extrabold text-primary">
                                Jalur pilihan Indonesia
                            </h2>
                            <Tautan
                                href="/jelajah"
                                className={kelas('inline-flex min-h-11 items-center gap-1 text-kecil font-bold text-brand-ink hover:underline', fokusTerlihat)}
                            >
                                <span>Lihat semua jalur</span>
                            </Tautan>
                        </div>

                        {daftarPilihan.length === 0 ? (
                            <div className="mt-3 flex flex-1 flex-col items-center justify-center rounded-utama border border-subtle bg-surface p-8 text-center">
                                <p className="text-subjudul font-bold text-primary">Katalog jalur sedang disiapkan kurator</p>
                                <p className="mt-1 max-w-md text-kecil text-secondary">
                                    Jelajahi daftar jalur lengkap atau masuk ke akun Anda untuk memeriksa kesiapan pendakian.
                                </p>
                                <div className="mt-4 flex flex-wrap gap-2">
                                    <Button size="sm" href="/jelajah" className="rounded-full!">
                                        Buka Jelajah
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <ul className="mt-3 grid flex-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                {daftarPilihan.map((jalur) => {
                                    const foto = fotoGunung(jalur.slug || jalur.gunung, jalur.foto);
                                    const menantang = jalur.teknis?.toLowerCase().includes('tinggi') || jalur.slug.includes('gede');
                                    const labelPil = menantang ? 'Menantang' : jalur.gaya;
                                    const ringkas = [jalur.jarakKm, jalur.durasi].filter(Boolean).join(' · ');

                                    return (
                                        <li key={jalur.slug} className="flex">
                                            <article className="group relative flex w-full flex-col overflow-hidden rounded-utama border border-subtle bg-surface transition-colors hover:border-control">
                                                <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-sunken">
                                                    <img
                                                        src={foto}
                                                        alt={`${jalur.nama}, ${jalur.gunung}`}
                                                        className="h-full w-full object-cover transition-transform duration-sedang ease-gerak group-hover:scale-[1.03]"
                                                    />
                                                    <span
                                                        className={kelas(
                                                            'absolute left-3 top-3 rounded-full px-3 py-1 text-label font-bold shadow-overlay',
                                                            menantang
                                                                ? 'bg-warn-100 text-warn-900'
                                                                : 'bg-surface/95 text-primary',
                                                        )}
                                                    >
                                                        {labelPil}
                                                    </span>
                                                    <Link
                                                        href={auth.user ? '/trails/saved' : login.url()}
                                                        aria-label={`Simpan ${jalur.nama}`}
                                                        className={kelas(
                                                            'absolute right-2.5 top-2.5 z-20 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-surface/95 text-primary shadow-overlay hover:bg-brand-100 hover:text-brand-900',
                                                            fokusTerlihat,
                                                        )}
                                                    >
                                                        <Icon name="bookmark-simple" size={16} />
                                                    </Link>
                                                </div>

                                                <div className="flex flex-1 flex-col justify-between p-4">
                                                    <div>
                                                        <h3 className="text-subjudul font-extrabold text-primary">
                                                            <Tautan
                                                                href={jalur.url}
                                                                className={kelas(
                                                                    'inline-flex min-h-11 items-center after:absolute after:inset-0 hover:text-brand-ink',
                                                                    fokusTerlihat,
                                                                )}
                                                            >
                                                                {jalur.nama}
                                                            </Tautan>
                                                        </h3>
                                                        <p className="mt-1 text-label text-muted">
                                                            {[jalur.mdpl, jalur.provinsi].filter(Boolean).join(' · ')}
                                                        </p>
                                                    </div>

                                                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-subtle pt-3">
                                                        <span data-angka="" className="text-meta font-semibold text-secondary">
                                                            {ringkas || jalur.gunung}
                                                        </span>
                                                        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-label font-bold text-brand-900">
                                                            <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-700" />
                                                            <span>Pratinjau</span>
                                                        </span>
                                                    </div>
                                                </div>
                                            </article>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                </section>
            </div>
        </PublicLayout>
    );
}

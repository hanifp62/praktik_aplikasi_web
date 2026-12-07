import { Link, router, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { ThemePicker } from '@/components/ui/ThemePicker';
import { VisualGunung, type TitikElevasiRingkas } from '@/components/ui/VisualGunung';
import { fokusTerlihat } from '@/components/ui/gaya';
import { PublicLayout } from '@/layouts/PublicLayout';
import { kelas } from '@/lib/kelas';
import { dashboard, login, register } from '@/routes';
import { index as trailsIndex } from '@/routes/trails';
import type { PropsBersama } from '@/types';

type ContohJalurPublik = {
    slug: string;
    nama: string;
    gunung: string;
    provinsi: string;
    mdpl: string | null;
    jarakKm: string | null;
    tanjakanM: string | null;
    durasi: string | null;
    gaya: string;
    jumlahPos: number;
    profilElevasi: TitikElevasiRingkas[] | null;
    url: string;
};

type WelcomeProps = PropsBersama & {
    contohJalur?: ContohJalurPublik[];
    totalJalur?: number;
};

const langkah = [
    ['Ceritakan pengalaman Anda', 'Catat riwayat pendakian, medan yang pernah dilalui, dan pengalaman navigasi untuk membentuk profil awal Anda.'],
    ['Pahami kecocokan jalur', 'Setiap jalur dinilai terhadap profil dan gaya trip Anda tanpa skor persen, lengkap dengan alasan dan kekurangan yang perlu disiapkan.'],
    ['Siapkan dan lacak di ponsel', 'Checklist persiapan menyesuaikan jalur dan gaya trip, lalu sinkron otomatis ke aplikasi mobile saat berangkat.'],
] as const;

/**
 * Halaman depan publik Figma v4 (Fase W1-01): hero asimetris, bilah pencarian jalur
 * horizontal bergaya Traveloka, kartu promo aplikasi mobile gelap berdampingan dengan
 * grid jalur pilihan Indonesia, serta transparansi sumber data resmi dan BMKG.
 */
export default function Welcome() {
    const { auth, merek, contohJalur = [], totalJalur = 0 } = usePage<WelcomeProps>().props;
    const [modalPasang, setModalPasang] = useState(false);
    const [kataKunci, setKataKunci] = useState('');
    const [gaya, setGaya] = useState('');
    const [kecocokan, setKecocokan] = useState('');
    const [lapisan, setLapisan] = useState<'topografi' | 'satelit'>('topografi');
    const [mencari, setMencari] = useState(false);

    const jalurUnggulan = contohJalur[0] ?? null;

    const saatCari = (e: FormEvent) => {
        e.preventDefault();
        setMencari(true);

        if (auth.user) {
            const parameter: Record<string, string> = {};
            if (kataKunci.trim() !== '') parameter.search = kataKunci.trim();
            if (gaya !== '') parameter.jenis = gaya;
            if (kecocokan !== '') parameter.kecocokan = kecocokan;
            if (lapisan === 'satelit') parameter.lapisan = 'satelit';

            router.get(trailsIndex.url(), parameter, { onFinish: () => setMencari(false) });
            return;
        }

        const parameter: Record<string, string> = {};
        if (kataKunci.trim() !== '') parameter.q = kataKunci.trim();
        if (gaya !== '') parameter.gaya = gaya;
        if (kecocokan !== '') parameter.kecocokan = kecocokan;
        if (lapisan === 'satelit') parameter.lapisan = 'satelit';

        router.get('/jelajah', parameter, { onFinish: () => setMencari(false) });
    };

    return (
        <PublicLayout aktif="beranda" modalTerbuka={modalPasang} onUbahModal={setModalPasang} kaki={<ThemePicker compact />}>
            <section className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6 lg:pt-12">
                <div className="grid items-center gap-8 lg:grid-cols-12">
                    <div className="space-y-5 lg:col-span-6">
                        <p className="inline-flex items-center gap-2 rounded-full border border-subtle bg-brand-100 px-3.5 py-1.5 text-meta font-bold text-brand-900">
                            <Icon name="pos" size={16} />
                            <span>{merek.tagline}</span>
                        </p>

                        <h1 className="max-w-xl text-balance text-tampilan text-primary sm:text-[2.5rem] sm:leading-[1.1]">
                            Pilih jalur gunung yang paling tepat.
                        </h1>

                        <p className="max-w-xl text-isi text-secondary">
                            Memount menyatukan karakteristik jalur, penilaian kecocokan berbasis pengalaman Anda, status resmi balai,
                            prakiraan wilayah BMKG, dan persiapan keberangkatan dalam satu perjalanan utuh.
                        </p>

                        <div className="flex flex-wrap gap-3 pt-1">
                            {auth.user ? (
                                <>
                                    <Button href={dashboard.url()}>Buka dasbor</Button>
                                    <Button variant="secondary" href={trailsIndex.url()}>
                                        Jelajah jalur
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <Button href="/jelajah">Jelajah jalur</Button>
                                    <Button variant="secondary" onClick={() => setModalPasang(true)}>
                                        Pasang di Ponsel
                                    </Button>
                                    <Button variant="secondary" href={register.url()}>
                                        Buat profil
                                    </Button>
                                </>
                            )}
                        </div>

                        <div className="flex flex-wrap gap-2 pt-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface px-3 py-1.5 text-meta font-semibold text-secondary">
                                <Icon name="check" size={16} className="text-brand-ink" />
                                Route Fit tanpa persen
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface px-3 py-1.5 text-meta font-semibold text-secondary">
                                <Icon name="clock" size={16} className="text-brand-ink" />
                                BMKG cuaca wilayah
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface px-3 py-1.5 text-meta font-semibold text-secondary">
                                <Icon name="map-trifold" size={16} className="text-brand-ink" />
                                Peta topografi &amp; satelit
                            </span>
                        </div>
                    </div>

                    <div className="lg:col-span-6">
                        <div className="rounded-utama border border-subtle bg-surface p-3 sm:p-4">
                            <VisualGunung
                                rasio="hero"
                                judul={jalurUnggulan ? `${jalurUnggulan.nama}, ${jalurUnggulan.gunung}` : 'Katalog jalur gunung Indonesia'}
                                subjudul={
                                    jalurUnggulan
                                        ? [jalurUnggulan.mdpl, jalurUnggulan.jarakKm, jalurUnggulan.tanjakanM ? `↑${jalurUnggulan.tanjakanM}` : null]
                                              .filter(Boolean)
                                              .join(' · ')
                                        : 'Data kontur, pos, dan elevasi terkurasi'
                                }
                                lencana={totalJalur > 0 ? `${totalJalur} jalur terbit` : 'Katalog terkurasi'}
                                profil={jalurUnggulan?.profilElevasi ?? null}
                            />
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1">
                                <div className="min-w-0">
                                    <p className="text-meta font-bold text-primary">
                                        {jalurUnggulan ? `Pratinjau jalur: ${jalurUnggulan.nama}` : 'Peta interaktif siap dijelajahi'}
                                    </p>
                                    <p className="text-label text-muted">
                                        {jalurUnggulan
                                            ? `${jalurUnggulan.provinsi} · ${jalurUnggulan.jumlahPos} titik pos tercatat`
                                            : 'Bandingkan karakteristik jalur sebelum menyusun rencana'}
                                    </p>
                                </div>
                                <Button size="sm" variant="secondary" href={jalurUnggulan ? jalurUnggulan.url : '/jelajah'}>
                                    Lihat peta
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bilah cari dan saring horizontal (pola Traveloka, Figma W1-01). */}
                <form
                    onSubmit={saatCari}
                    aria-label="Cari dan saring jalur pendakian"
                    className="mt-8 rounded-utama border border-subtle bg-surface p-4 sm:p-5"
                >
                    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-12 lg:items-end">
                        <div className="lg:col-span-4">
                            <label htmlFor="cari-beranda" className="block text-meta font-bold text-primary">
                                Mau ke mana?
                            </label>
                            <div className="relative mt-1.5">
                                <Icon name="magnifying-glass" size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
                                <input
                                    id="cari-beranda"
                                    type="search"
                                    value={kataKunci}
                                    onChange={(e) => setKataKunci(e.target.value)}
                                    placeholder="Nama gunung, jalur, atau provinsi..."
                                    className="min-h-11 w-full rounded-tombol border border-control bg-surface-sunken py-2.5 pl-10 pr-3.5 text-isi text-primary placeholder:text-muted focus:border-brand-600 focus:ring-2 focus:ring-brand-600"
                                />
                            </div>
                        </div>

                        <div className="lg:col-span-2">
                            <label htmlFor="gaya-beranda" className="block text-meta font-bold text-primary">
                                Gaya pendakian
                            </label>
                            <select
                                id="gaya-beranda"
                                value={gaya}
                                onChange={(e) => setGaya(e.target.value)}
                                className="mt-1.5 min-h-11 w-full rounded-tombol border border-control bg-surface-sunken px-3 py-2.5 text-isi text-primary focus:border-brand-600 focus:ring-2 focus:ring-brand-600"
                            >
                                <option value="">Semua gaya</option>
                                <option value="TEKTOK">Tektok (1 hari)</option>
                                <option value="CAMPING">Camping (menginap)</option>
                            </select>
                        </div>

                        <div className="lg:col-span-2">
                            <label htmlFor="kecocokan-beranda" className="block text-meta font-bold text-primary">
                                Kecocokan rute
                            </label>
                            <select
                                id="kecocokan-beranda"
                                value={kecocokan}
                                onChange={(e) => setKecocokan(e.target.value)}
                                className="mt-1.5 min-h-11 w-full rounded-tombol border border-control bg-surface-sunken px-3 py-2.5 text-isi text-primary focus:border-brand-600 focus:ring-2 focus:ring-brand-600"
                            >
                                <option value="">Semua label</option>
                                <option value="COCOK">Cocok</option>
                                <option value="PERLU_PERSIAPAN">Perlu persiapan</option>
                                <option value="KURANG_COCOK">Kurang cocok</option>
                            </select>
                        </div>

                        <div className="lg:col-span-2">
                            <label htmlFor="lapisan-beranda" className="block text-meta font-bold text-primary">
                                Lapisan peta
                            </label>
                            <select
                                id="lapisan-beranda"
                                value={lapisan}
                                onChange={(e) => setLapisan(e.target.value === 'satelit' ? 'satelit' : 'topografi')}
                                className="mt-1.5 min-h-11 w-full rounded-tombol border border-control bg-surface-sunken px-3 py-2.5 text-isi text-primary focus:border-brand-600 focus:ring-2 focus:ring-brand-600"
                            >
                                <option value="topografi">Topografi</option>
                                <option value="satelit">Satelit</option>
                            </select>
                        </div>

                        <div className="lg:col-span-2">
                            <Button type="submit" processing={mencari} className="w-full">
                                Cari jalur
                            </Button>
                        </div>
                    </div>
                </form>
            </section>

            {/* Seksi promo mobile gelap + grid jalur pilihan Indonesia (Figma W1-01). */}
            <section className="border-t border-subtle bg-surface py-12">
                <div className="mx-auto max-w-7xl px-4 sm:px-6">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <p className="text-meta font-bold text-brand-ink">Katalog terpublikasi</p>
                            <h2 className="mt-1 text-judul-kartu text-primary">Jalur pilihan Indonesia</h2>
                            <p className="mt-1 max-w-2xl text-kecil text-secondary">
                                Ringkasan tetap jalur yang lolos gerbang publikasi. Status resmi dan prakiraan cuaca tampil di dalam
                                aplikasi setelah masuk agar tidak basi di salinan mesin pencari.
                            </p>
                        </div>
                        <Button variant="secondary" size="sm" href="/jelajah">
                            Lihat semua jalur
                        </Button>
                    </div>

                    <div className="mt-6 grid gap-4 lg:grid-cols-12">
                        {/* Kartu promo Aplikasi Mobile (kontras tenang di Terang & Gelap AAA) */}
                        <div className="flex flex-col justify-between rounded-utama border border-brand-200 bg-brand-50 p-6 text-primary lg:col-span-4">
                            <div>
                                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-700 px-3 py-1 text-label font-bold text-on-brand">
                                    <Icon name="pos" size={16} />
                                    Khusus Aplikasi Ponsel
                                </span>
                                <h3 className="mt-4 text-judul-kartu text-primary">
                                    Lacak GPS dan peta luring di gunung
                                </h3>
                                <p className="mt-2 text-kecil text-secondary">
                                    Pasang Memount langsung ke layar utama ponsel tanpa toko aplikasi. Rencana trip dari laptop
                                    otomatis sinkron ke mode lapangan 7:1.
                                </p>
                            </div>
                            <div className="mt-6 flex flex-wrap gap-2">
                                <Button onClick={() => setModalPasang(true)}>
                                    <Icon name="arrow-down" size={16} />
                                    Pasang Sekarang
                                </Button>
                                <Button variant="secondary" href="/aplikasi-mobile">
                                    Pelajari
                                </Button>
                            </div>
                        </div>

                        {/* Grid 3 kartu jalur pilihan */}
                        <div className="lg:col-span-8">
                            {contohJalur.length > 0 ? (
                                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    {contohJalur.map((jalur) => {
                                        const angka = [
                                            jalur.jarakKm,
                                            jalur.tanjakanM ? `↑${jalur.tanjakanM}` : null,
                                            jalur.durasi,
                                        ].filter((nilai): nilai is string => nilai !== null);

                                        return (
                                            <li key={jalur.slug} className="flex">
                                                <Link
                                                    href={jalur.url}
                                                    className={kelas(
                                                        'flex w-full flex-col justify-between rounded-kartu border border-subtle bg-canvas p-3.5 transition-colors hover:border-control',
                                                        fokusTerlihat,
                                                    )}
                                                >
                                                    <div>
                                                        <VisualGunung
                                                            rasio="ringkas"
                                                            judul={jalur.nama}
                                                            subjudul={jalur.gunung}
                                                            lencana={jalur.gaya}
                                                            profil={jalur.profilElevasi}
                                                        />
                                                        <p className="mt-3 text-meta text-secondary">
                                                            {jalur.gunung}
                                                            {jalur.mdpl ? ` · ${jalur.mdpl}` : ''}
                                                            {jalur.provinsi ? `, ${jalur.provinsi}` : ''}
                                                        </p>
                                                        <h3 className="mt-0.5 text-subjudul font-bold text-primary">{jalur.nama}</h3>
                                                    </div>
                                                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-subtle pt-3">
                                                        {angka.length > 0 ? (
                                                            <p data-angka="" className="text-meta font-medium text-secondary">
                                                                {angka.join(' · ')}
                                                            </p>
                                                        ) : (
                                                            <p className="text-meta text-muted">Ringkasan sedang dilengkapi</p>
                                                        )}
                                                        <span className="shrink-0 text-meta font-bold text-brand-ink">Pratinjau</span>
                                                    </div>
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            ) : (
                                <div className="flex h-full flex-col justify-center rounded-kartu border border-subtle bg-canvas p-6">
                                    <p className="text-subjudul text-primary">Katalog jalur sedang disiapkan</p>
                                    <p className="mt-1 text-kecil text-secondary">
                                        Buka halaman jelajah atau masuk ke akun Anda untuk melihat jalur yang sudah terbit.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Bagaimana cara kerjanya */}
            <section className="border-t border-subtle bg-surface-sunken py-12">
                <div className="mx-auto max-w-7xl px-4 sm:px-6">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <p className="text-meta font-bold text-brand-ink">Alur perjalanan</p>
                            <h2 className="mt-1 text-judul-kartu text-primary">Bagaimana cara kerjanya</h2>
                        </div>
                        {!auth.user ? (
                            <div className="flex flex-wrap gap-2">
                                <Button size="sm" href={register.url()}>
                                    Mulai buat profil
                                </Button>
                                <Button variant="secondary" size="sm" href={login.url()}>
                                    Masuk
                                </Button>
                            </div>
                        ) : null}
                    </div>
                    <ol className="mt-6 grid gap-4 md:grid-cols-3">
                        {langkah.map(([judul, penjelasan], i) => (
                            <li key={judul} className="rounded-kartu border border-subtle bg-surface p-5">
                                <span className="inline-flex size-9 items-center justify-center rounded-full bg-brand-700 text-kecil font-extrabold text-on-brand">
                                    {i + 1}
                                </span>
                                <h3 className="mt-4 text-subjudul font-bold text-primary">{judul}</h3>
                                <p className="mt-1.5 text-kecil text-secondary">{penjelasan}</p>
                            </li>
                        ))}
                    </ol>
                </div>
            </section>

            {/* Dari mana datanya (BMKG & sumber resmi) */}
            <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="text-meta font-bold text-brand-ink">Transparansi sumber</p>
                        <h2 className="mt-1 text-judul-kartu text-primary">Data resmi, terpisah dari opini</h2>
                    </div>
                    <Button variant="secondary" size="sm" href="/data-resmi">
                        Pelajari standar data resmi
                    </Button>
                </div>

                <div className="mt-6 grid gap-4 md:grid-cols-3">
                    <div className="rounded-kartu border border-subtle bg-surface p-5">
                        <p className="text-meta font-bold text-brand-ink">Prakiraan cuaca BMKG</p>
                        <p className="mt-2 text-kecil text-secondary">
                            Prakiraan diambil dari BMKG untuk wilayah administrasi di sekitar jalur, bukan untuk titik elevasi tinggi.
                            Kondisi di gunung dapat berubah jauh lebih cepat daripada area permukiman di bawahnya.
                        </p>
                    </div>
                    <div className="rounded-kartu border border-subtle bg-surface p-5">
                        <p className="text-meta font-bold text-brand-ink">Status resmi jalur dan PVMBG</p>
                        <p className="mt-2 text-kecil text-secondary">
                            Status dicatat beserta sumber pengelola kawasan dan waktu verifikasinya. Tanpa keterangan resmi, status
                            ditampilkan sebagai Belum diketahui, bukan ditebak sebagai Buka.
                        </p>
                    </div>
                    <div className="rounded-kartu border border-dashed border-community-500 bg-community-50 p-5">
                        <p className="text-meta font-bold text-community-900">Laporan komunitas terpisah</p>
                        <p className="mt-2 text-kecil text-community-900">
                            Catatan kondisi lapangan dari sesama pendaki dimoderasi dan selalu dipisah secara visual dari keterangan
                            resmi balai agar sumbernya tidak pernah tertukar.
                        </p>
                    </div>
                </div>

                <p className="mt-6 rounded-kartu border border-warn-300 bg-warn-50 p-4 text-kecil text-warn-900">
                    Memount membantu Anda memutuskan secara sadar dan tidak menggantikan keputusan Anda di lapangan. Keterangan dari
                    pengelola kawasan dan basecamp setempat tetap paling menentukan.
                </p>
            </section>
        </PublicLayout>
    );
}

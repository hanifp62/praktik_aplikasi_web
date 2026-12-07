import { router, usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import { FormInformasiProfil } from '@/components/akun/FormInformasiProfil';
import { FormKataSandi } from '@/components/akun/FormKataSandi';
import { HapusAkun } from '@/components/akun/HapusAkun';
import type { IdentitasProfilData, KabarProfil, PengalamanProfil, PerlengkapanProfil, PreferensiProfil } from '@/components/profil/types';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { ModalPasangMobile } from '@/components/ui/ModalPasangMobile';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { AppLayout } from '@/layouts/AppLayout';
import { kelas } from '@/lib/kelas';
import { keluar, useKeadaanKeluar } from '@/luring/keluar';
import { simpan as simpanTema } from '@/routes/tema';
import type { PropsBersama } from '@/types';

interface PerangkatMobileItem {
    id: number;
    nama: string;
    platform: string;
    paketLuring: string[];
    sinkronTerakhir: string;
}

interface Props extends PropsBersama {
    status: string | null;
    perluVerifikasi: boolean;
    rekamJejak: boolean;
    pesanJejak: string | null;
    petunjukSandi: string;
    perangkatMobile?: PerangkatMobileItem[];
    identitas: IdentitasProfilData;
    pengalaman: PengalamanProfil;
    preferensi: PreferensiProfil;
    perlengkapan: PerlengkapanProfil;
    kabar: KabarProfil | null;
}

type TabProfil = 'profil' | 'tema' | 'perangkat' | 'keamanan';

const daftarTab: Array<{ id: TabProfil; label: string }> = [
    { id: 'profil', label: 'Profil & pengalaman' },
    { id: 'tema', label: 'Tema tampilan' },
    { id: 'perangkat', label: 'Perangkat mobile' },
    { id: 'keamanan', label: 'Keamanan & sandi' },
];

/**
 * Profil & Pengaturan persis prototipe Figma (W2-08 & W4-01..W4-03):
 * - Sidebar kiri putih: avatar + nama + email, 4 tab teks bersih, dan tombol lembut merah "Keluar dari akun".
 * - Kanan: satu kartu putih bersih per tab (Profil & pengalaman, Tema tampilan visual 2 kartu,
 *   Perangkat mobile tersinkron dari DB nyata, Keamanan & sesi dengan aksi ubah sandi & keluar semua sesi).
 */
export default function Edit() {
    const {
        auth,
        tema,
        perangkat,
        status,
        perluVerifikasi,
        petunjukSandi,
        perangkatMobile = [],
        pengalaman,
        preferensi,
        kabar,
        errors,
    } = usePage<Props>().props;

    const keadaanKeluar = useKeadaanKeluar('kartu');
    const [modalPasang, setModalPasang] = useState(false);
    const [ubahSandiTerbuka, setUbahSandiTerbuka] = useState(false);
    const [ubahIdentitasTerbuka, setUbahIdentitasTerbuka] = useState(false);
    const [sedangKeluarSemua, setSedangKeluarSemua] = useState(false);

    const [sedangGelap, setSedangGelap] = useState<boolean>(() => {
        if (tema === 'dark') return true;
        if (tema === 'light') return false;
        return typeof window !== 'undefined' && Boolean(window.temaGelapAktif?.());
    });

    useEffect(() => {
        if (tema === 'dark') setSedangGelap(true);
        else if (tema === 'light') setSedangGelap(false);
        else setSedangGelap(typeof window !== 'undefined' && Boolean(window.temaGelapAktif?.()));
    }, [tema]);

    const tabAwal = (): TabProfil => {
        if (errors?.current_password || errors?.password || errors?.email || errors?.name) return 'keamanan';
        if (kabar?.bagian === 'privasi') return 'perangkat';
        return 'profil';
    };

    const [tabAktif, setTabAktif] = useState<TabProfil>(tabAwal);

    useEffect(() => {
        if (errors?.current_password || errors?.password || errors?.email || errors?.name) {
            setTabAktif('keamanan');
            if (errors?.current_password || errors?.password) setUbahSandiTerbuka(true);
        }
    }, [errors]);

    const pilihTema = (target: 'light' | 'dark') => {
        router.post(
            simpanTema.url(),
            { tema: target },
            {
                preserveScroll: true,
                onSuccess: () => window.terapkanTema?.(),
            },
        );
    };

    const keluarSemuaSesi = () => {
        setSedangKeluarSemua(true);
        router.post('/profile/logout-all', {}, { onFinish: () => setSedangKeluarSemua(false) });
    };

    const cariRincian = (daftar: Array<{ label: string; nilai: string | null }>, kata: string): string => {
        return daftar.find((r) => r.label.toLowerCase().includes(kata.toLowerCase()))?.nilai ?? 'Belum dicatat';
    };

    const perangkatUtama = perangkatMobile[0] ?? null;

    return (
        <div className="py-6 lg:py-8">
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
                <h1 className="sr-only">Profil &amp; pengaturan akun</h1>

                {/* Tab horizontal untuk layar sempit */}
                <div role="tablist" aria-label="Menu pengaturan profil" className="relative mb-5 flex gap-2 overflow-x-auto pb-1 lg:hidden">
                    {daftarTab.map((tab) => {
                        const terpilih = tabAktif === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={terpilih}
                                onClick={() => setTabAktif(tab.id)}
                                className={kelas(
                                    'min-h-11 shrink-0 rounded-full border px-4 text-meta font-semibold transition-colors',
                                    terpilih
                                        ? 'border-brand-700 bg-brand-700 text-on-brand'
                                        : 'border-subtle bg-surface text-secondary',
                                    fokusTerlihat,
                                )}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                <div className="grid gap-7 lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:items-start">
                    {/* Sidebar putih bersih persis Figma W2-08 & W4-01..03 */}
                    <aside aria-label="Menu pengaturan profil" className="hidden lg:sticky lg:top-[calc(var(--kepala-atas)+var(--pesan-jaringan,0px)+1.5rem)] lg:block">
                        <div className="rounded-utama border border-subtle bg-surface p-4">
                            <div className="mb-4 flex items-center gap-3 pb-2">
                                <Avatar nama={auth.user?.name ?? ''} foto={auth.user?.foto ?? null} ukuran={44} />
                                <div className="min-w-0">
                                    <p className="truncate text-kecil font-extrabold text-primary">{auth.user?.name ?? ''}</p>
                                    <p className="truncate text-label text-muted">{auth.user?.email ?? ''}</p>
                                </div>
                            </div>

                            <div role="tablist" aria-orientation="vertical" className="space-y-1">
                                {daftarTab.map((tab) => {
                                    const terpilih = tabAktif === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            role="tab"
                                            aria-selected={terpilih}
                                            onClick={() => setTabAktif(tab.id)}
                                            className={kelas(
                                                'flex min-h-11 w-full items-center rounded-control px-3.5 text-left text-meta transition-colors',
                                                terpilih
                                                    ? 'bg-brand-100 font-bold text-brand-900'
                                                    : 'font-medium text-secondary hover:bg-surface-sunken hover:text-primary',
                                                fokusTerlihat,
                                                umpanTekan,
                                            )}
                                        >
                                            {tab.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="mt-4 border-t border-subtle pt-4">
                                <button
                                    type="button"
                                    onClick={() => void keluar(perangkat?.kunci ?? null, 'kartu')}
                                    aria-busy={keadaanKeluar.sibuk}
                                    className={kelas(
                                        'flex min-h-11 w-full items-center justify-center rounded-control bg-danger-100 px-3 text-meta font-bold text-danger-900 hover:opacity-90',
                                        fokusTerlihat,
                                        umpanTekan,
                                    )}
                                >
                                    Keluar dari akun
                                </button>
                                {keadaanKeluar.pesan ? (
                                    <p role="status" className="mt-2 text-center text-label text-secondary">
                                        {keadaanKeluar.pesan}
                                    </p>
                                ) : null}
                            </div>
                        </div>
                    </aside>

                    {/* Kartu konten tab aktif */}
                    <div className="min-w-0 space-y-6">
                        {status ? (
                            <p role="status" className="rounded-kartu border border-brand-300 bg-brand-100 px-4 py-3 text-kecil font-semibold text-brand-900">
                                {status}
                            </p>
                        ) : null}

                        {/* TAB 1: Profil & pengalaman (Figma W2-08) */}
                        {tabAktif === 'profil' ? (
                            <section className="rounded-utama border border-subtle bg-surface p-6 sm:p-7">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <h2 className="text-bagian font-extrabold text-primary">Profil &amp; pengalaman pendaki</h2>
                                    <Button variant="secondary" size="sm" href={pengalaman.ubah} className="rounded-full!">
                                        Ubah pengalaman
                                    </Button>
                                </div>

                                <dl className="mt-5 divide-y divide-subtle border-y border-subtle text-kecil">
                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Tingkat pengalaman</dt>
                                        <dd className="font-bold text-primary">{cariRincian(pengalaman.rincian, 'tingkat')}</dd>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Tanjakan tertinggi tercatat</dt>
                                        <dd data-angka="" className="font-bold text-primary">
                                            {cariRincian(pengalaman.rincian, 'tanjakan')}
                                        </dd>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Gaya pendakian favorit</dt>
                                        <dd className="font-bold text-primary">{cariRincian(preferensi.rincian, 'jenis')}</dd>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Basis penilaian Route Fit</dt>
                                        <dd className="font-bold text-primary">Profil pribadi + riwayat selesai</dd>
                                    </div>
                                </dl>

                                <div className="mt-6 flex flex-wrap gap-3">
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => pilihTema(sedangGelap ? 'light' : 'dark')}
                                        className="rounded-full! border-subtle! bg-surface-sunken!"
                                    >
                                        <Icon name={sedangGelap ? 'sun' : 'moon'} size={16} />
                                        {sedangGelap ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Gelap AAA'}
                                    </Button>
                                    <Button
                                        variant="primary"
                                        size="sm"
                                        onClick={() => setModalPasang(true)}
                                        className="rounded-full!"
                                    >
                                        <Icon name="device-mobile" size={16} />
                                        Pasang &amp; hubungkan ponsel
                                    </Button>
                                </div>
                            </section>
                        ) : null}

                        {/* TAB 2: Tema tampilan (Figma W4-01) */}
                        {tabAktif === 'tema' ? (
                            <section className="rounded-utama border border-subtle bg-surface p-6 sm:p-7">
                                <h2 className="text-bagian font-extrabold text-primary">Tema tampilan Web</h2>

                                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                                    {/* Kartu Mode Terang */}
                                    <div
                                        className={kelas(
                                            'flex flex-col justify-between rounded-utama border-2 p-5 transition-colors',
                                            !sedangGelap ? 'border-brand-700 bg-surface' : 'border-subtle bg-surface-sunken',
                                        )}
                                    >
                                        <div>
                                            <p className="text-subjudul font-extrabold text-primary">
                                                Mode Terang{!sedangGelap ? ' · Aktif' : ''}
                                            </p>
                                            <p className="mt-1.5 text-meta text-secondary">
                                                Latar bersih kontras tinggi untuk tinjauan jalur di dalam ruangan.
                                            </p>
                                        </div>
                                        {sedangGelap ? (
                                            <div className="mt-5">
                                                <Button size="sm" onClick={() => pilihTema('light')} className="rounded-full!">
                                                    Gunakan Mode Terang
                                                </Button>
                                            </div>
                                        ) : null}
                                    </div>

                                    {/* Kartu Mode Gelap AAA */}
                                    <div
                                        className={kelas(
                                            'flex flex-col justify-between rounded-utama border-2 bg-surface-forest p-5 text-forest transition-colors',
                                            sedangGelap ? 'border-brand-400' : 'border-transparent',
                                        )}
                                    >
                                        <div>
                                            <p className="text-subjudul font-extrabold text-forest">
                                                Mode Gelap AAA{sedangGelap ? ' · Aktif' : ''}
                                            </p>
                                            <p className="mt-1.5 text-meta text-forest-muted">
                                                Kontras tinggi hemat mata, selaras dengan Mode Lapangan di ponsel.
                                            </p>
                                        </div>
                                        {!sedangGelap ? (
                                            <div className="mt-5">
                                                <Button size="sm" onClick={() => pilihTema('dark')} className="rounded-full!">
                                                    Gunakan Mode Gelap
                                                </Button>
                                            </div>
                                        ) : null}
                                    </div>
                                </div>
                            </section>
                        ) : null}

                        {/* TAB 3: Perangkat mobile (Figma W4-02) */}
                        {tabAktif === 'perangkat' ? (
                            <section className="rounded-utama border border-subtle bg-surface p-6 sm:p-7">
                                <h2 className="text-bagian font-extrabold text-primary">Perangkat mobile tersinkron</h2>

                                <dl className="mt-5 divide-y divide-subtle border-y border-subtle text-kecil">
                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Perangkat aktif</dt>
                                        <dd className="font-bold text-primary">
                                            {perangkatUtama ? perangkatUtama.nama : 'Belum ada perangkat ditautkan'}
                                        </dd>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Sinkronisasi terakhir</dt>
                                        <dd className="font-bold text-primary">
                                            {perangkatUtama ? perangkatUtama.sinkronTerakhir : '-'}
                                        </dd>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Peta luring tersimpan</dt>
                                        <dd className="font-bold text-primary">
                                            {perangkatUtama && perangkatUtama.paketLuring.length > 0
                                                ? `${perangkatUtama.paketLuring.length} paket jalur (${perangkatUtama.paketLuring.join(', ')})`
                                                : 'Belum ada paket luring'}
                                        </dd>
                                    </div>
                                </dl>

                                <div className="mt-6 flex flex-wrap gap-3">
                                    <Button variant="primary" size="sm" onClick={() => setModalPasang(true)} className="rounded-full!">
                                        <Icon name="device-mobile" size={16} />
                                        Pasang &amp; tautkan perangkat baru
                                    </Button>
                                    <Button variant="secondary" size="sm" href="/mobile" className="rounded-full!">
                                        Buka Memount Mobile (/mobile)
                                    </Button>
                                </div>
                            </section>
                        ) : null}

                        {/* TAB 4: Keamanan & sandi (Figma W4-03) */}
                        {tabAktif === 'keamanan' ? (
                            <section className="space-y-6 rounded-utama border border-subtle bg-surface p-6 sm:p-7">
                                <h2 className="text-bagian font-extrabold text-primary">Keamanan &amp; sesi</h2>

                                <dl className="divide-y divide-subtle border-y border-subtle text-kecil">
                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Email akun</dt>
                                        <dd className="flex items-center gap-2 font-bold text-primary">
                                            <span>{auth.user?.email}</span>
                                            {!perluVerifikasi ? (
                                                <span className="rounded-full bg-fit-cocok px-2.5 py-0.5 text-label font-bold text-fit-cocok-teks">
                                                    Terverifikasi
                                                </span>
                                            ) : null}
                                        </dd>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Kata sandi</dt>
                                        <dd className="flex items-center gap-3">
                                            <span className="text-muted">••••••••••••</span>
                                            <button
                                                type="button"
                                                onClick={() => setUbahSandiTerbuka((v) => !v)}
                                                className="min-h-11 text-meta font-bold text-brand-ink hover:underline"
                                            >
                                                {ubahSandiTerbuka ? 'Tutup' : 'Ubah sandi'}
                                            </button>
                                        </dd>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Nama &amp; identitas</dt>
                                        <dd>
                                            <button
                                                type="button"
                                                onClick={() => setUbahIdentitasTerbuka((v) => !v)}
                                                className="min-h-11 text-meta font-bold text-brand-ink hover:underline"
                                            >
                                                {ubahIdentitasTerbuka ? 'Tutup' : 'Ubah nama / email'}
                                            </button>
                                        </dd>
                                    </div>
                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Sesi aktif</dt>
                                        <dd className="font-bold text-primary">
                                            Web Desktop + {perangkatMobile.length} perangkat Mobile
                                        </dd>
                                    </div>
                                </dl>

                                {ubahIdentitasTerbuka ? (
                                    <div className="pt-2">
                                        <FormInformasiProfil perluVerifikasi={perluVerifikasi} status={status} />
                                    </div>
                                ) : null}

                                {ubahSandiTerbuka ? (
                                    <div className="pt-2">
                                        <FormKataSandi petunjukSandi={petunjukSandi} />
                                    </div>
                                ) : null}

                                <div className="flex flex-wrap items-center gap-3 pt-1">
                                    <button
                                        type="button"
                                        disabled={sedangKeluarSemua}
                                        onClick={keluarSemuaSesi}
                                        className={kelas(
                                            'inline-flex min-h-11 items-center rounded-full bg-danger-100 px-5 text-meta font-bold text-danger-900 hover:opacity-90',
                                            fokusTerlihat,
                                            umpanTekan,
                                        )}
                                    >
                                        {sedangKeluarSemua ? 'Mengakhiri semua sesi...' : 'Keluar dari semua sesi Web'}
                                    </button>
                                </div>

                                <details className="border-t border-subtle pt-4">
                                    <summary className="cursor-pointer text-label font-semibold text-muted">
                                        Hapus akun secara permanen
                                    </summary>
                                    <div className="mt-4">
                                        <HapusAkun />
                                    </div>
                                </details>
                            </section>
                        ) : null}
                    </div>
                </div>

                <ModalPasangMobile terbuka={modalPasang} onTutup={() => setModalPasang(false)} />
            </div>
        </div>
    );
}

Edit.layout = (page: ReactNode) => <AppLayout>{page}</AppLayout>;

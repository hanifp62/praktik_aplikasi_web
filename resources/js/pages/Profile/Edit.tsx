import { usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import { FormInformasiProfil } from '@/components/akun/FormInformasiProfil';
import { FormKataSandi } from '@/components/akun/FormKataSandi';
import { FormRekamJejak } from '@/components/akun/FormRekamJejak';
import { HapusAkun } from '@/components/akun/HapusAkun';
import { PintuAkun } from '@/components/akun/PintuAkun';
import { BagianRincian } from '@/components/profil/BagianRincian';
import { DataLokasi } from '@/components/profil/DataLokasi';
import { IdentitasProfil } from '@/components/profil/IdentitasProfil';
import { PerlengkapanPribadi } from '@/components/profil/PerlengkapanPribadi';
import { TampilanProfil } from '@/components/profil/TampilanProfil';
import type { IdentitasProfilData, KabarProfil, PengalamanProfil, PerlengkapanProfil, PreferensiProfil } from '@/components/profil/types';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Icon, type NamaIkon } from '@/components/ui/Icon';
import { usePasangPwa } from '@/components/ui/ModalPasangMobile';
import { PageHeader } from '@/components/ui/PageHeader';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { AppLayout } from '@/layouts/AppLayout';
import { kelas } from '@/lib/kelas';
import { dashboard } from '@/routes';
import type { PropsBersama } from '@/types';

interface Props extends PropsBersama {
    status: string | null;
    perluVerifikasi: boolean;
    rekamJejak: boolean;
    pesanJejak: string | null;
    petunjukSandi: string;
    identitas: IdentitasProfilData;
    pengalaman: PengalamanProfil;
    preferensi: PreferensiProfil;
    perlengkapan: PerlengkapanProfil;
    kabar: KabarProfil | null;
}

type TabProfil = 'profil' | 'tema' | 'perangkat' | 'keamanan';

const daftarTab: Array<{ id: TabProfil; label: string; ikon: NamaIkon }> = [
    { id: 'profil', label: 'Profil & pengalaman', ikon: 'user' },
    { id: 'tema', label: 'Tema tampilan', ikon: 'sliders-horizontal' },
    { id: 'perangkat', label: 'Perangkat mobile', ikon: 'pos' },
    { id: 'keamanan', label: 'Keamanan & sandi', ikon: 'lock-simple' },
];

/**
 * Profil & Pengaturan Figma v4 (W2-07 & W4-01..03): tata letak dua kolom dengan bilah tab
 * samping di layar lebar (Profil & pengalaman, Tema tampilan, Perangkat mobile, Keamanan &
 * sandi) dan tab gulir ringkas di ponsel. Seluruh aksi nyata tetap tersedia dan aktif.
 */
export default function Edit() {
    const { auth, status, perluVerifikasi, rekamJejak, pesanJejak, petunjukSandi, identitas, pengalaman, preferensi, perlengkapan, kabar, errors } = usePage<Props>().props;
    const { bisaPrompt, status: statusPwa, pasangSekarang } = usePasangPwa();

    const tabAwal = (): TabProfil => {
        if (errors?.current_password || errors?.password || errors?.email || errors?.name || status) {
            return 'keamanan';
        }
        if (kabar?.bagian === 'privasi') {
            return 'perangkat';
        }
        return 'profil';
    };

    const [tabAktif, setTabAktif] = useState<TabProfil>(tabAwal);

    useEffect(() => {
        if (errors?.current_password || errors?.password || errors?.email || errors?.name || status) {
            setTabAktif('keamanan');
        } else if (kabar?.bagian === 'privasi') {
            setTabAktif('perangkat');
        }
    }, [errors, status, kabar]);

    return (
        <div className="py-6 lg:py-8">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <PageHeader induk={{ href: dashboard.url(), label: 'Beranda' }} title="Profil & pengaturan" description="Kelola pengalaman pendakian, tema tampilan, perangkat mobile, dan keamanan akun Anda." />

                {/* Tab gulir horizontal di ponsel/tablet (< 1024 px) */}
                <div role="tablist" aria-label="Bagian pengaturan profil" className="relative mb-6 flex gap-2 overflow-x-auto pb-1 lg:hidden">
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
                                    'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-meta font-semibold transition-colors',
                                    terpilih
                                        ? 'border-brand-700 bg-brand-700 text-on-brand'
                                        : 'border-control bg-surface text-secondary hover:bg-surface-sunken hover:text-primary',
                                    fokusTerlihat,
                                    umpanTekan,
                                )}
                            >
                                <Icon name={tab.ikon} size={16} />
                                <span>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>

                <div className="grid gap-8 lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:items-start">
                    {/* Sidebar navigasi pengaturan di desktop (Figma W2-07 & W4-01) */}
                    <aside aria-label="Menu pengaturan profil" className="hidden space-y-4 lg:sticky lg:top-[calc(var(--kepala-atas)+var(--pesan-jaringan,0px)+1.5rem)] lg:block">
                        <nav className="rounded-utama border border-subtle bg-surface p-4">
                            <div className="mb-4 flex items-center gap-3 border-b border-subtle pb-4">
                                <Avatar nama={auth.user?.name ?? ''} foto={auth.user?.foto ?? null} ukuran={44} />
                                <div className="min-w-0">
                                    <p className="text-kecil font-extrabold text-primary">{auth.user?.name ?? ''}</p>
                                    <p className="break-all text-label text-muted">{auth.user?.email ?? ''}</p>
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
                                                'flex min-h-11 w-full items-center gap-2.5 rounded-control px-3.5 text-left text-kecil transition-colors',
                                                terpilih
                                                    ? 'bg-brand-100 font-bold text-brand-900'
                                                    : 'font-medium text-secondary hover:bg-surface-sunken hover:text-primary',
                                                fokusTerlihat,
                                                umpanTekan,
                                            )}
                                        >
                                            <Icon name={tab.ikon} size={20} />
                                            <span>{tab.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </nav>

                        <PintuAkun />
                    </aside>

                    {/* Isi tab aktif */}
                    <div className="min-w-0 space-y-6">
                        {tabAktif === 'profil' ? (
                            <>
                                <IdentitasProfil identitas={identitas} kabar={kabar} />

                                <BagianRincian id="judul-pengalaman" judul="Pengalaman" rincian={pengalaman.rincian} ubah={pengalaman.lengkap ? pengalaman.ubah : null}>
                                    <p className="mt-3 text-kecil text-secondary">
                                        Ini masukan, bukan sertifikasi. Riwayat dipakai sebagai konteks penilaian, tetapi tingkat Anda tidak naik otomatis. Ubah sendiri bila menurut Anda sudah berubah.
                                    </p>
                                    {pengalaman.lengkap ? null : (
                                        <Button href={pengalaman.ubah} className="mt-3">
                                            Isi profil pendaki
                                        </Button>
                                    )}
                                </BagianRincian>

                                <BagianRincian id="judul-preferensi" judul="Preferensi" rincian={preferensi.rincian} ubah={pengalaman.lengkap ? preferensi.ubah : null} />

                                <PerlengkapanPribadi perlengkapan={perlengkapan} kabar={kabar} />
                            </>
                        ) : null}

                        {tabAktif === 'tema' ? <TampilanProfil /> : null}

                        {tabAktif === 'perangkat' ? (
                            <>
                                <Card
                                    title="Aplikasi Memount Mobile (PWA)"
                                    subtitle="Pasang ke layar utama ponsel untuk mode lapangan kontras tinggi 7:1 dan pelacakan GPS."
                                >
                                    <p className="text-kecil text-secondary">
                                        Rencana trip, checklist persiapan kritis, dan profil pendakian dari perangkat ini otomatis tersinkron ke ponsel Anda saat masuk dengan akun yang sama.
                                    </p>

                                    <div className="mt-4 empty:hidden">
                                        {statusPwa === 'terpasang' ? (
                                            <Alert variant="success">
                                                Memount sudah terpasang sebagai aplikasi di perangkat ini.
                                            </Alert>
                                        ) : null}
                                        {statusPwa === 'memasang' ? (
                                            <Alert variant="info">
                                                Aplikasi Memount sedang dipasang melalui konfirmasi peramban.
                                            </Alert>
                                        ) : null}
                                        {statusPwa === 'panduan' ? (
                                            <Alert variant="info" title="Cara pasang cepat">
                                                Android Chrome/Edge: menu tiga titik lalu Tambahkan ke layar utama. iPhone Safari: tombol Bagikan lalu Tambah ke Layar Utama.
                                            </Alert>
                                        ) : null}
                                    </div>

                                    <div className="mt-4 flex flex-wrap gap-2">
                                        <Button size="sm" onClick={pasangSekarang}>
                                            <Icon name="arrow-down" size={16} />
                                            {statusPwa === 'terpasang'
                                                ? 'Sudah terpasang'
                                                : bisaPrompt
                                                    ? 'Pasang Aplikasi Sekarang (Otomatis)'
                                                    : 'Lihat panduan pasang'}
                                        </Button>
                                        <Button variant="secondary" size="sm" href="/aplikasi-mobile">
                                            Detail fitur mobile
                                        </Button>
                                    </div>
                                </Card>

                                <FormRekamJejak rekamJejak={rekamJejak} pesan={pesanJejak} />
                                <DataLokasi kabar={kabar} />
                            </>
                        ) : null}

                        {tabAktif === 'keamanan' ? (
                            <>
                                <FormInformasiProfil perluVerifikasi={perluVerifikasi} status={status} />
                                <FormKataSandi petunjukSandi={petunjukSandi} />

                                <div className="lg:hidden">
                                    <PintuAkun />
                                </div>

                                <div className="border-t border-subtle pt-6">
                                    <HapusAkun />
                                </div>
                            </>
                        ) : null}
                    </div>
                </div>
            </div>
        </div>
    );
}

Edit.layout = (page: ReactNode) => <AppLayout>{page}</AppLayout>;

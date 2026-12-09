import { router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { FormInformasiProfil } from '@/components/akun/FormInformasiProfil';
import { FormKataSandi } from '@/components/akun/FormKataSandi';
import { HapusAkun } from '@/components/akun/HapusAkun';
import { IsianKataSandi } from '@/components/akun/IsianKataSandi';
import type { IdentitasProfilData, KabarProfil, PengalamanProfil, PerlengkapanProfil, PreferensiProfil } from '@/components/profil/types';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormField } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { ModalPasangMobile } from '@/components/ui/ModalPasangMobile';
import { fokusTerlihat, tombolTautan, umpanTekan } from '@/components/ui/gaya';
import { AppLayout } from '@/layouts/AppLayout';
import { kelas } from '@/lib/kelas';
import { keluar, useKeadaanKeluar } from '@/luring/keluar';
import { simpan as simpanTema } from '@/routes/tema';
import { index as trailsIndex } from '@/routes/trails';
import type { PropsBersama } from '@/types';

interface PerangkatMobileItem {
    id: number;
    nama: string;
    platform: string;
    paketLuring: string[];
    sinkronTerakhir: string;
}

interface PreferensiJelajahData {
    nilai: {
        region_preference: string;
        interest_regions: string[];
        preferred_trip_type: string;
        preferred_duration: string;
        target_mountain_id: number | null;
        target_mountain_name: string | null;
    };
    pilihan: {
        provinsi: string[];
        wilayah: Array<{ nilai: string; label: string; provinsi?: string[] }>;
        gunung: Array<{ id: number; nama: string; slug: string; provinsi: string; kawasan?: string | null; mdpl: number | null }>;
        jenisTrip: Array<{ nilai: string; label: string }>;
        durasi: Array<{ nilai: string; label: string }>;
    };
}

interface KeamananData {
    emailTersamar: string;
    hasManualPassword: boolean;
    hasGoogleLink: boolean;
    phone: string | null;
    phoneTersamar: string | null;
    phoneTerverifikasi: boolean;
    mfaAktif: boolean;
    mfaMetode: 'totp' | 'email' | null;
    sisaKodePemulihan: number;
    setupMfa: { metode: 'totp' | 'email'; rahasia: string | null; uri: string | null } | null;
    kodePemulihanBaru: string[] | null;
    kabarKeamanan: { purpose: string; teks: string } | null;
}

interface Props extends PropsBersama {
    status: string | null;
    perluVerifikasi: boolean;
    rekamJejak: boolean;
    pesanJejak: string | null;
    petunjukSandi: string;
    perangkatMobile?: PerangkatMobileItem[];
    preferensiJelajah?: PreferensiJelajahData;
    keamanan?: KeamananData;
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
 * Profil & Pengaturan akun:
 * - Tab 1: ringkasan pengalaman + penyunting preferensi daerah & gunung tujuan yang bisa diubah kapan saja.
 * - Tab 2: tema tampilan (Mode Terang & Mode Gelap AAA).
 * - Tab 3: perangkat mobile tersinkron.
 * - Tab 4: keamanan bertingkat (konfirmasi sandi/OTP email, nomor HP, MFA TOTP/Email + kode pemulihan, keluar semua sesi).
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
        preferensiJelajah,
        keamanan,
        pengalaman,
        preferensi,
        kabar,
        errors,
    } = usePage<Props>().props;

    const keadaanKeluar = useKeadaanKeluar('kartu');
    const [modalPasang, setModalPasang] = useState(false);
    const [ubahSandiTerbuka, setUbahSandiTerbuka] = useState(false);
    const [ubahIdentitasTerbuka, setUbahIdentitasTerbuka] = useState(false);
    const [ubahPhoneTerbuka, setUbahPhoneTerbuka] = useState(false);
    const [kelolaMfaTerbuka, setKelolaMfaTerbuka] = useState(Boolean(keamanan?.setupMfa || keamanan?.kodePemulihanBaru));
    const [sedangKeluarSemua, setSedangKeluarSemua] = useState(false);
    const [mengirimOtpPhone, setMengirimOtpPhone] = useState(false);
    const [mengirimOtpMfa, setMengirimOtpMfa] = useState(false);
    const [menyiapkanMfa, setMenyiapkanMfa] = useState(false);
    const [salinBerhasil, setSalinBerhasil] = useState(false);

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

    const adaGalatKeamanan = Boolean(
        errors?.current_password || errors?.password || errors?.email || errors?.name || errors?.otp_code || errors?.phone || errors?.mfa_code,
    );

    const tabAwal = (): TabProfil => {
        if (adaGalatKeamanan || keamanan?.setupMfa || keamanan?.kodePemulihanBaru || keamanan?.kabarKeamanan) return 'keamanan';
        if (kabar?.bagian === 'privasi') return 'perangkat';
        return 'profil';
    };

    const [tabAktif, setTabAktif] = useState<TabProfil>(tabAwal);

    useEffect(() => {
        if (adaGalatKeamanan) {
            setTabAktif('keamanan');
            if (errors?.password) setUbahSandiTerbuka(true);
            if (errors?.email || errors?.name) setUbahIdentitasTerbuka(true);
            if (errors?.phone) setUbahPhoneTerbuka(true);
            if (errors?.mfa_code) setKelolaMfaTerbuka(true);
        }
    }, [adaGalatKeamanan, errors]);

    useEffect(() => {
        if (keamanan?.setupMfa || keamanan?.kodePemulihanBaru) {
            setTabAktif('keamanan');
            setKelolaMfaTerbuka(true);
        }
    }, [keamanan?.setupMfa, keamanan?.kodePemulihanBaru]);

    // Form Preferensi Daerah & Gunung Tujuan (Tab 1)
    const formPreferensi = useForm({
        region_preference: preferensiJelajah?.nilai.region_preference ?? '',
        interest_regions: preferensiJelajah?.nilai.interest_regions ?? [],
        preferred_trip_type: preferensiJelajah?.nilai.preferred_trip_type ?? 'CAMPING',
        preferred_duration: preferensiJelajah?.nilai.preferred_duration ?? '',
        target_mountain_id: preferensiJelajah?.nilai.target_mountain_id ? String(preferensiJelajah.nilai.target_mountain_id) : '',
    });

    const kawasanUntukProvinsi = (provinsi: string): string | null => {
        if (!provinsi || !preferensiJelajah) return null;
        const target = provinsi.trim().toLowerCase();
        const cocok = preferensiJelajah.pilihan.wilayah.find((w) =>
            (w.provinsi ?? []).some((p) => p.toLowerCase() === target),
        );
        return cocok?.nilai ?? null;
    };

    const ubahDaerahUtama = (provinsiBaru: string) => {
        const kawasanBaru = kawasanUntukProvinsi(provinsiBaru);
        const gunungSaatIni = preferensiJelajah?.pilihan.gunung.find(
            (g) => String(g.id) === formPreferensi.data.target_mountain_id,
        );
        const resetGunung = Boolean(
            provinsiBaru !== '' && gunungSaatIni && gunungSaatIni.provinsi.toLowerCase() !== provinsiBaru.toLowerCase(),
        );

        formPreferensi.setData((data) => {
            const wilayahBerikut =
                kawasanBaru === null
                    ? data.interest_regions
                    : data.interest_regions.includes(kawasanBaru)
                      ? data.interest_regions
                      : [kawasanBaru, ...data.interest_regions];

            return {
                ...data,
                region_preference: provinsiBaru,
                target_mountain_id: resetGunung ? '' : data.target_mountain_id,
                interest_regions: wilayahBerikut,
            };
        });
    };

    const ubahGunungTujuan = (idStr: string) => {
        const terpilih = preferensiJelajah?.pilihan.gunung.find((g) => String(g.id) === idStr);
        const provinsiGunung = terpilih?.provinsi ?? '';
        const kawasanGunung = terpilih?.kawasan ?? kawasanUntukProvinsi(provinsiGunung);

        formPreferensi.setData((data) => {
            const wilayahBerikut =
                kawasanGunung === null
                    ? data.interest_regions
                    : data.interest_regions.includes(kawasanGunung)
                      ? data.interest_regions
                      : [kawasanGunung, ...data.interest_regions];

            return {
                ...data,
                target_mountain_id: idStr,
                region_preference: provinsiGunung !== '' ? provinsiGunung : data.region_preference,
                interest_regions: wilayahBerikut,
            };
        });
    };

    const resetPreferensiLokasi = () => {
        formPreferensi.setData((data) => ({
            ...data,
            region_preference: '',
            target_mountain_id: '',
            interest_regions: [],
        }));
    };

    const toggleWilayahMinat = (kode: string) => {
        const kini = formPreferensi.data.interest_regions;
        const baru = kini.includes(kode) ? kini.filter((w) => w !== kode) : [...kini, kode];
        formPreferensi.setData('interest_regions', baru);
    };

    const simpanPreferensiJelajah = (e: FormEvent) => {
        e.preventDefault();
        formPreferensi.transform((data) => ({
            ...data,
            target_mountain_id: data.target_mountain_id !== '' ? Number(data.target_mountain_id) : null,
            preferred_duration: data.preferred_duration !== '' ? data.preferred_duration : null,
        }));
        formPreferensi.put('/profile/preferensi-jelajah', { preserveScroll: true });
    };

    // Form Nomor HP / WhatsApp (Tab 4)
    const hasManualPassword = keamanan?.hasManualPassword ?? true;
    const formPhone = useForm({
        phone: keamanan?.phone ?? '',
        verification_mode: hasManualPassword ? 'password' : 'otp',
        current_password: '',
        otp_code: '',
    });

    const kirimOtpUntuk = (purpose: string, targetValue?: string, setter?: (v: boolean) => void) => {
        setter?.(true);
        router.post(
            '/profile/security/otp',
            { purpose, ...(targetValue ? { target_value: targetValue } : {}) },
            {
                preserveScroll: true,
                onFinish: () => setter?.(false),
            },
        );
    };

    const simpanPhone = (e: FormEvent) => {
        e.preventDefault();
        formPhone.put('/profile/security/phone', {
            preserveScroll: true,
            onSuccess: () => {
                formPhone.setData('current_password', '');
                formPhone.setData('otp_code', '');
            },
        });
    };

    // Form Aktivasi & Penonaktifan MFA (Tab 4)
    const formEnableMfa = useForm({
        method: keamanan?.setupMfa?.metode ?? 'totp',
        mfa_code: '',
        verification_mode: hasManualPassword ? 'password' : 'otp',
        current_password: '',
        otp_code: '',
    });

    useEffect(() => {
        if (keamanan?.setupMfa?.metode) {
            formEnableMfa.setData('method', keamanan.setupMfa.metode);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [keamanan?.setupMfa?.metode]);

    const mulaiSetupMfa = (method: 'totp' | 'email') => {
        setMenyiapkanMfa(true);
        router.post('/profile/security/mfa/setup', { method }, { preserveScroll: true, onFinish: () => setMenyiapkanMfa(false) });
    };

    const aktifkanMfa = (e: FormEvent) => {
        e.preventDefault();
        formEnableMfa.post('/profile/security/mfa/enable', {
            preserveScroll: true,
            onSuccess: () => formEnableMfa.reset('mfa_code', 'current_password', 'otp_code'),
        });
    };

    const formDisableMfa = useForm({
        verification_mode: hasManualPassword ? 'password' : 'otp',
        current_password: '',
        otp_code: '',
        mfa_code: '',
    });

    const nonaktifkanMfa = (e: FormEvent) => {
        e.preventDefault();
        formDisableMfa.post('/profile/security/mfa/disable', {
            preserveScroll: true,
            onSuccess: () => formDisableMfa.reset('current_password', 'otp_code', 'mfa_code'),
        });
    };

    const pilihTema = (target: 'light' | 'dark' | 'system') => {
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

    const salinTeks = (nilai: string) => {
        if (typeof navigator !== 'undefined' && navigator.clipboard) {
            void navigator.clipboard.writeText(nilai);
            setSalinBerhasil(true);
            setTimeout(() => setSalinBerhasil(false), 2000);
        }
    };

    const perangkatUtama = perangkatMobile[0] ?? null;
    const jelajahSesuaiPilihanUrl = formPreferensi.data.region_preference
        ? trailsIndex.url({ query: { region: formPreferensi.data.region_preference } })
        : trailsIndex.url();

    const gunungTerpilih = preferensiJelajah?.pilihan.gunung.find(
        (g) => String(g.id) === formPreferensi.data.target_mountain_id,
    );
    const gunungDiDaerah =
        formPreferensi.data.region_preference !== ''
            ? (preferensiJelajah?.pilihan.gunung ?? []).filter(
                  (g) => g.provinsi.toLowerCase() === formPreferensi.data.region_preference.toLowerCase(),
              )
            : [];
    const gunungLainnya =
        formPreferensi.data.region_preference !== ''
            ? (preferensiJelajah?.pilihan.gunung ?? []).filter(
                  (g) => g.provinsi.toLowerCase() !== formPreferensi.data.region_preference.toLowerCase(),
              )
            : (preferensiJelajah?.pilihan.gunung ?? []);
    const kawasanDaerahUtama = kawasanUntukProvinsi(formPreferensi.data.region_preference);
    const labelKawasanTerpilih = (preferensiJelajah?.pilihan.wilayah ?? [])
        .filter((w) => formPreferensi.data.interest_regions.includes(w.nilai))
        .map((w) => w.label);
    const labelGayaTerpilih =
        preferensiJelajah?.pilihan.jenisTrip.find((j) => j.nilai === formPreferensi.data.preferred_trip_type)?.label ??
        formPreferensi.data.preferred_trip_type;
    const temaPilihanSaatIni: 'light' | 'dark' | 'system' =
        tema === 'dark' ? 'dark' : tema === 'light' ? 'light' : 'system';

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
                    {/* Sidebar putih bersih */}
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

                        {/* TAB 1: Profil & pengalaman + Preferensi Daerah & Gunung Tujuan */}
                        {tabAktif === 'profil' ? (
                            <div className="space-y-6">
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
                                            <dt className="text-secondary">Daerah tujuan utama</dt>
                                            <dd className="font-bold text-primary">
                                                {preferensiJelajah?.nilai.region_preference || 'Semua daerah'}
                                            </dd>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                            <dt className="text-secondary">Gunung tujuan</dt>
                                            <dd className="font-bold text-primary">
                                                {preferensiJelajah?.nilai.target_mountain_name || 'Belum dipilih'}
                                            </dd>
                                        </div>
                                        <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                            <dt className="text-secondary">Wilayah minat</dt>
                                            <dd className="font-bold text-primary">{cariRincian(preferensi.rincian, 'wilayah')}</dd>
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

                                {preferensiJelajah ? (
                                    <section className="rounded-utama border border-subtle bg-surface p-6 sm:p-7">
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div>
                                                <h2 className="text-bagian font-extrabold text-primary">Ubah preferensi daerah &amp; gunung tujuan</h2>
                                                <p className="mt-1 text-kecil text-secondary">
                                                    Pilih daerah utama atau langsung pilih gunung tujuan. Keduanya otomatis selaras dan menjadi prioritas rekomendasi di Beranda serta Jelajah &amp; peta.
                                                </p>
                                            </div>
                                            {(formPreferensi.data.region_preference !== '' ||
                                                formPreferensi.data.target_mountain_id !== '' ||
                                                formPreferensi.data.interest_regions.length > 0) ? (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={resetPreferensiLokasi}
                                                    className="rounded-full!"
                                                >
                                                    Reset ke semua daerah
                                                </Button>
                                            ) : null}
                                        </div>

                                        <form onSubmit={simpanPreferensiJelajah} className="mt-5 space-y-5">
                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <div>
                                                    <label htmlFor="pref_region" className="block text-meta font-semibold text-primary">
                                                        1. Daerah / provinsi utama
                                                    </label>
                                                    <select
                                                        id="pref_region"
                                                        name="region_preference"
                                                        value={formPreferensi.data.region_preference}
                                                        onChange={(e) => ubahDaerahUtama(e.target.value)}
                                                        className={kelas(
                                                            'mt-1.5 min-h-11 w-full rounded-control border border-control bg-surface px-3.5 text-kecil text-primary',
                                                            fokusTerlihat,
                                                        )}
                                                    >
                                                        <option value="">Semua daerah di Indonesia</option>
                                                        {preferensiJelajah.pilihan.provinsi.map((prov) => (
                                                            <option key={prov} value={prov}>
                                                                {prov}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <p className="mt-1 text-label text-muted">
                                                        Memilih provinsi otomatis menyelaraskan daftar gunung dan kawasan minat.
                                                    </p>
                                                    {formPreferensi.errors.region_preference ? (
                                                        <p className="mt-1 text-label text-danger-900">{formPreferensi.errors.region_preference}</p>
                                                    ) : null}
                                                </div>

                                                <div>
                                                    <label htmlFor="pref_target_mountain" className="block text-meta font-semibold text-primary">
                                                        2. Gunung tujuan utama
                                                    </label>
                                                    <select
                                                        id="pref_target_mountain"
                                                        name="target_mountain_id"
                                                        value={formPreferensi.data.target_mountain_id}
                                                        onChange={(e) => ubahGunungTujuan(e.target.value)}
                                                        className={kelas(
                                                            'mt-1.5 min-h-11 w-full rounded-control border border-control bg-surface px-3.5 text-kecil text-primary',
                                                            fokusTerlihat,
                                                        )}
                                                    >
                                                        <option value="">Belum memilih gunung tujuan</option>
                                                        {gunungDiDaerah.length > 0 ? (
                                                            <optgroup label={`Di ${formPreferensi.data.region_preference}`}>
                                                                {gunungDiDaerah.map((g) => (
                                                                    <option key={g.id} value={String(g.id)}>
                                                                        {g.nama}{g.mdpl ? ` (${g.mdpl} mdpl)` : ''}
                                                                    </option>
                                                                ))}
                                                            </optgroup>
                                                        ) : null}
                                                        <optgroup label={gunungDiDaerah.length > 0 ? 'Gunung Indonesia lainnya' : 'Daftar gunung Indonesia'}>
                                                            {gunungLainnya.map((g) => (
                                                                <option key={g.id} value={String(g.id)}>
                                                                    {g.nama} ({g.provinsi}{g.mdpl ? ` · ${g.mdpl} mdpl` : ''})
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                    </select>
                                                    <p className="mt-1 text-label text-muted">
                                                        Memilih gunung tujuan otomatis menyesuaikan daerah utamanya.
                                                    </p>
                                                    {formPreferensi.errors.target_mountain_id ? (
                                                        <p className="mt-1 text-label text-danger-900">{formPreferensi.errors.target_mountain_id}</p>
                                                    ) : null}
                                                </div>
                                            </div>

                                            <div className="grid gap-4 sm:grid-cols-2">
                                                <div>
                                                    <span className="block text-meta font-semibold text-primary">3. Gaya pendakian favorit</span>
                                                    <div role="group" aria-label="Gaya pendakian favorit" className="mt-2 flex flex-wrap gap-2">
                                                        {preferensiJelajah.pilihan.jenisTrip.length === 0 ? (
                                                            <p className="text-label text-muted">Pilihan gaya belum tersedia.</p>
                                                        ) : (
                                                            preferensiJelajah.pilihan.jenisTrip.map((item) => {
                                                                const aktif = formPreferensi.data.preferred_trip_type === item.nilai;
                                                                return (
                                                                    <button
                                                                        key={item.nilai}
                                                                        type="button"
                                                                        aria-pressed={aktif}
                                                                        onClick={() => formPreferensi.setData('preferred_trip_type', item.nilai)}
                                                                        className={kelas(
                                                                            'min-h-11 rounded-full border px-4 text-label font-semibold transition-colors',
                                                                            aktif
                                                                                ? 'border-brand-700 bg-brand-700 text-on-brand'
                                                                                : 'border-control bg-surface text-secondary hover:bg-surface-sunken hover:text-primary',
                                                                            fokusTerlihat,
                                                                            umpanTekan,
                                                                        )}
                                                                    >
                                                                        {item.label}
                                                                    </button>
                                                                );
                                                            })
                                                        )}
                                                    </div>
                                                </div>

                                                <div>
                                                    <label htmlFor="pref_duration" className="block text-meta font-semibold text-primary">
                                                        Lama pendakian favorit
                                                    </label>
                                                    <select
                                                        id="pref_duration"
                                                        name="preferred_duration"
                                                        value={formPreferensi.data.preferred_duration}
                                                        onChange={(e) => formPreferensi.setData('preferred_duration', e.target.value)}
                                                        className={kelas(
                                                            'mt-1.5 min-h-11 w-full rounded-control border border-control bg-surface px-3.5 text-kecil text-primary',
                                                            fokusTerlihat,
                                                        )}
                                                    >
                                                        <option value="">Fleksibel</option>
                                                        {preferensiJelajah.pilihan.durasi.map((d) => (
                                                            <option key={d.nilai} value={d.nilai}>
                                                                {d.label}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>

                                            <div>
                                                <span className="block text-meta font-semibold text-primary">Kawasan jelajah tambahan (opsional)</span>
                                                <p className="mt-0.5 text-label text-muted">
                                                    Kawasan dari daerah utama otomatis terpilih. Anda boleh menambahkan kawasan lain untuk memperluas rekomendasi.
                                                </p>
                                                <div role="group" aria-label="Wilayah minat pendakian" className="mt-2 flex flex-wrap gap-2">
                                                    {preferensiJelajah.pilihan.wilayah.length === 0 ? (
                                                        <p className="text-label text-muted">Pilihan wilayah belum tersedia.</p>
                                                    ) : (
                                                        preferensiJelajah.pilihan.wilayah.map((w) => {
                                                            const aktif = formPreferensi.data.interest_regions.includes(w.nilai);
                                                            const otomatisDariDaerah = kawasanDaerahUtama === w.nilai;
                                                            return (
                                                                <button
                                                                    key={w.nilai}
                                                                    type="button"
                                                                    aria-pressed={aktif}
                                                                    onClick={() => toggleWilayahMinat(w.nilai)}
                                                                    className={kelas(
                                                                        'min-h-11 rounded-full border px-3.5 text-label font-semibold transition-colors',
                                                                        aktif
                                                                            ? 'border-brand-700 bg-brand-700 text-on-brand'
                                                                            : 'border-control bg-surface text-secondary hover:bg-surface-sunken hover:text-primary',
                                                                        fokusTerlihat,
                                                                        umpanTekan,
                                                                    )}
                                                                >
                                                                    {w.label}{otomatisDariDaerah ? ' (utama)' : ''}
                                                                </button>
                                                            );
                                                        })
                                                    )}
                                                </div>
                                            </div>

                                            <div className="rounded-kartu border border-subtle bg-surface-sunken px-4 py-3 text-kecil text-secondary">
                                                <p className="font-bold text-primary">Ringkasan arah rekomendasi</p>
                                                <p className="mt-1">
                                                    {gunungTerpilih
                                                        ? `Memprioritaskan ${gunungTerpilih.nama} (${gunungTerpilih.provinsi})`
                                                        : formPreferensi.data.region_preference
                                                          ? `Memprioritaskan jalur di ${formPreferensi.data.region_preference}`
                                                          : labelKawasanTerpilih.length > 0
                                                            ? `Memprioritaskan kawasan ${labelKawasanTerpilih.join(', ')}`
                                                            : 'Menampilkan seluruh jalur gunung di Indonesia'}
                                                    {labelGayaTerpilih ? ` dengan gaya favorit ${labelGayaTerpilih}.` : '.'}
                                                </p>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-3 pt-1">
                                                <Button type="submit" processing={formPreferensi.processing} className="rounded-full! px-5!">
                                                    Simpan preferensi
                                                </Button>
                                                <Button
                                                    variant="secondary"
                                                    href={jelajahSesuaiPilihanUrl}
                                                    className="rounded-full! px-5!"
                                                >
                                                    Lihat rekomendasi di Jelajah &amp; peta
                                                </Button>
                                            </div>
                                        </form>
                                    </section>
                                ) : null}
                            </div>
                        ) : null}

                        {/* TAB 2: Tema tampilan ringkas */}
                        {tabAktif === 'tema' ? (
                            <section className="rounded-utama border border-subtle bg-surface p-6 sm:p-7">
                                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="min-w-0">
                                        <h2 className="text-bagian font-extrabold text-primary">Tema tampilan Web</h2>
                                        <p className="mt-1 text-kecil text-secondary">
                                            Pilih tampilan terang, gelap kontras tinggi AAA, atau ikuti pengaturan perangkat Anda.
                                        </p>
                                    </div>

                                    <div
                                        role="group"
                                        aria-label="Pilih tema tampilan Web"
                                        className="inline-flex shrink-0 flex-wrap items-center gap-1 rounded-full border border-control bg-surface-sunken p-1"
                                    >
                                        {(
                                            [
                                                { id: 'light', label: 'Terang', ikon: 'sun' },
                                                { id: 'dark', label: 'Gelap AAA', ikon: 'moon' },
                                                { id: 'system', label: 'Sistem', ikon: 'sliders-horizontal' },
                                            ] as const
                                        ).map((opsi) => {
                                            const aktif = temaPilihanSaatIni === opsi.id;
                                            return (
                                                <button
                                                    key={opsi.id}
                                                    type="button"
                                                    aria-pressed={aktif}
                                                    onClick={() => pilihTema(opsi.id)}
                                                    className={kelas(
                                                        'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-meta font-bold transition-colors',
                                                        aktif
                                                            ? 'border-brand-700 bg-brand-700 text-on-brand'
                                                            : 'border-transparent bg-transparent text-secondary hover:bg-surface hover:text-primary',
                                                        fokusTerlihat,
                                                        umpanTekan,
                                                    )}
                                                >
                                                    <Icon name={opsi.ikon} size={16} />
                                                    <span>{opsi.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <p className="mt-4 border-t border-subtle pt-3 text-meta text-secondary">
                                    Tema aktif saat ini:{' '}
                                    <strong className="text-primary">
                                        {temaPilihanSaatIni === 'system'
                                            ? `Ikuti perangkat (${sedangGelap ? 'Gelap AAA' : 'Terang'})`
                                            : sedangGelap
                                              ? 'Mode Gelap AAA'
                                              : 'Mode Terang'}
                                    </strong>
                                    . Anda juga dapat menggantinya langsung dari ikon matahari/bulan di bilah atas.
                                </p>
                            </section>
                        ) : null}

                        {/* TAB 3: Perangkat mobile */}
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

                        {/* TAB 4: Keamanan & sandi (Step-up, OTP, Nomor HP, MFA) */}
                        {tabAktif === 'keamanan' ? (
                            <section className="space-y-6 rounded-utama border border-subtle bg-surface p-6 sm:p-7">
                                <div>
                                    <h2 className="text-bagian font-extrabold text-primary">Keamanan &amp; sesi</h2>
                                    <p className="mt-1 text-kecil text-secondary">
                                        Setiap perubahan sensitif (email, nomor HP, kata sandi, dan Verifikasi 2 Langkah) mewajibkan konfirmasi kata sandi lama atau kode OTP 6 digit ke email akun.
                                    </p>
                                </div>

                                <dl className="divide-y divide-subtle border-y border-subtle text-kecil">
                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Email akun</dt>
                                        <dd className="flex flex-wrap items-center gap-2 font-bold text-primary">
                                            <span>{auth.user?.email}</span>
                                            {!perluVerifikasi ? (
                                                <span className="rounded-full bg-fit-cocok px-2.5 py-0.5 text-label font-bold text-fit-cocok-teks">
                                                    Terverifikasi
                                                </span>
                                            ) : null}
                                        </dd>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Nomor HP / WhatsApp</dt>
                                        <dd className="flex items-center gap-3">
                                            <span className="font-bold text-primary">
                                                {keamanan?.phoneTersamar ?? 'Belum diatur'}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setUbahPhoneTerbuka((v) => !v)}
                                                className={tombolTautan}
                                            >
                                                {ubahPhoneTerbuka ? 'Tutup' : keamanan?.phone ? 'Ubah nomor' : 'Tambahkan nomor'}
                                            </button>
                                        </dd>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Kata sandi</dt>
                                        <dd className="flex items-center gap-3">
                                            <span className="text-muted">
                                                {hasManualPassword ? '••••••••••••' : 'Akun Google (belum diatur)'}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setUbahSandiTerbuka((v) => !v)}
                                                className={tombolTautan}
                                            >
                                                {ubahSandiTerbuka ? 'Tutup' : hasManualPassword ? 'Ubah sandi' : 'Atur sandi via OTP'}
                                            </button>
                                        </dd>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Verifikasi 2 Langkah (MFA)</dt>
                                        <dd className="flex flex-wrap items-center gap-3">
                                            {keamanan?.mfaAktif ? (
                                                <span className="rounded-full bg-fit-cocok px-2.5 py-0.5 text-label font-bold text-fit-cocok-teks">
                                                    Aktif · {keamanan.mfaMetode === 'email' ? 'Kode OTP Email' : 'Authenticator'}
                                                </span>
                                            ) : (
                                                <span className="rounded-full bg-warn-50 px-2.5 py-0.5 text-label font-semibold text-warn-900">
                                                    Belum aktif
                                                </span>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => setKelolaMfaTerbuka((v) => !v)}
                                                className={tombolTautan}
                                            >
                                                {kelolaMfaTerbuka ? 'Tutup' : keamanan?.mfaAktif ? 'Kelola MFA' : 'Aktifkan MFA'}
                                            </button>
                                        </dd>
                                    </div>

                                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                                        <dt className="text-secondary">Nama &amp; identitas</dt>
                                        <dd>
                                            <button
                                                type="button"
                                                onClick={() => setUbahIdentitasTerbuka((v) => !v)}
                                                className={tombolTautan}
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
                                        <FormInformasiProfil
                                            perluVerifikasi={perluVerifikasi}
                                            status={status}
                                            hasManualPassword={hasManualPassword}
                                            emailTersamar={keamanan?.emailTersamar}
                                            kabarKeamanan={keamanan?.kabarKeamanan}
                                        />
                                    </div>
                                ) : null}

                                {ubahPhoneTerbuka ? (
                                    <Card
                                        title="Nomor HP / WhatsApp Akun"
                                        subtitle="Digunakan untuk identitas kontak akun. Perubahan nomor wajib dikonfirmasi dengan kata sandi atau kode OTP email."
                                    >
                                        <form onSubmit={simpanPhone} className="max-w-xl space-y-4" noValidate>
                                            <FormField
                                                id="security_phone_input"
                                                name="phone"
                                                label="Nomor HP / WhatsApp"
                                                type="tel"
                                                placeholder="Contoh: 081234567890 atau +6281234567890"
                                                value={formPhone.data.phone}
                                                onChange={(e) => formPhone.setData('phone', e.target.value)}
                                                error={formPhone.errors.phone}
                                            />

                                            {hasManualPassword ? (
                                                <div role="group" aria-label="Metode konfirmasi nomor HP" className="flex flex-wrap gap-2">
                                                    {[
                                                        { nilai: 'password', label: 'Konfirmasi kata sandi' },
                                                        { nilai: 'otp', label: 'Kode OTP ke email' },
                                                    ].map((opsi) => {
                                                        const aktif = formPhone.data.verification_mode === opsi.nilai;
                                                        return (
                                                            <button
                                                                key={opsi.nilai}
                                                                type="button"
                                                                aria-pressed={aktif}
                                                                onClick={() => formPhone.setData('verification_mode', opsi.nilai)}
                                                                className={kelas(
                                                                    'min-h-11 rounded-full border px-3.5 text-label font-semibold transition-colors',
                                                                    aktif
                                                                        ? 'border-brand-700 bg-brand-700 text-on-brand'
                                                                        : 'border-subtle bg-surface text-secondary',
                                                                    fokusTerlihat,
                                                                    umpanTekan,
                                                                )}
                                                            >
                                                                {opsi.label}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            ) : null}

                                            {formPhone.data.verification_mode === 'password' && hasManualPassword ? (
                                                <IsianKataSandi
                                                    id="phone_current_password"
                                                    name="current_password"
                                                    label="Kata Sandi Saat Ini"
                                                    autoComplete="current-password"
                                                    value={formPhone.data.current_password}
                                                    onChange={(e) => formPhone.setData('current_password', e.target.value)}
                                                    error={formPhone.errors.current_password}
                                                />
                                            ) : (
                                                <div className="space-y-3 rounded-kartu border border-subtle bg-surface-sunken/70 p-4">
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <p className="text-label text-secondary">
                                                            Kirim kode OTP 6 digit ke {keamanan?.emailTersamar ?? auth.user?.email}.
                                                        </p>
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="secondary"
                                                            processing={mengirimOtpPhone}
                                                            onClick={() => kirimOtpUntuk('phone_change_otp', formPhone.data.phone, setMengirimOtpPhone)}
                                                            className="rounded-full!"
                                                        >
                                                            Kirim kode OTP
                                                        </Button>
                                                    </div>
                                                    {keamanan?.kabarKeamanan?.purpose === 'phone_change_otp' ? (
                                                        <p role="status" className="text-label font-semibold text-brand-ink">
                                                            {keamanan.kabarKeamanan.teks}
                                                        </p>
                                                    ) : null}
                                                    <FormField
                                                        id="phone_otp_code"
                                                        name="otp_code"
                                                        label="Kode OTP (6 digit)"
                                                        inputMode="numeric"
                                                        autoComplete="one-time-code"
                                                        value={formPhone.data.otp_code}
                                                        onChange={(e) => formPhone.setData('otp_code', e.target.value)}
                                                        error={formPhone.errors.otp_code}
                                                    />
                                                </div>
                                            )}

                                            <Button type="submit" processing={formPhone.processing}>Simpan nomor HP</Button>
                                        </form>
                                    </Card>
                                ) : null}

                                {ubahSandiTerbuka ? (
                                    <div className="pt-2">
                                        <FormKataSandi
                                            petunjukSandi={petunjukSandi}
                                            hasManualPassword={hasManualPassword}
                                            emailTersamar={keamanan?.emailTersamar}
                                            kabarKeamanan={keamanan?.kabarKeamanan}
                                        />
                                    </div>
                                ) : null}

                                {kelolaMfaTerbuka ? (
                                    <Card
                                        title="Verifikasi 2 Langkah (MFA)"
                                        subtitle="Tambahkan lapisan konfirmasi saat masuk dengan aplikasi Authenticator (TOTP) atau kode OTP email."
                                    >
                                        <div className="max-w-xl space-y-5">
                                            {keamanan?.kodePemulihanBaru && keamanan.kodePemulihanBaru.length > 0 ? (
                                                <div className="space-y-3 rounded-kartu border border-brand-300 bg-brand-100 p-4">
                                                    <p className="text-meta font-extrabold text-brand-900">
                                                        Simpan 8 kode pemulihan sekali pakai Anda sekarang
                                                    </p>
                                                    <p className="text-label text-brand-900">
                                                        Kode ini hanya ditampilkan satu kali. Gunakan jika Anda kehilangan akses ke Authenticator atau email.
                                                    </p>
                                                    <div className="grid grid-cols-2 gap-2 font-mono text-meta font-bold text-primary">
                                                        {keamanan.kodePemulihanBaru.map((kode) => (
                                                            <span key={kode} className="rounded-control border border-subtle bg-surface px-3 py-1.5 text-center">
                                                                {kode}
                                                            </span>
                                                        ))}
                                                    </div>
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="secondary"
                                                        onClick={() => salinTeks(keamanan.kodePemulihanBaru?.join('\n') ?? '')}
                                                        className="rounded-full!"
                                                    >
                                                        {salinBerhasil ? 'Kode disalin' : 'Salin semua kode pemulihan'}
                                                    </Button>
                                                </div>
                                            ) : null}

                                            {!keamanan?.mfaAktif ? (
                                                <div className="space-y-4">
                                                    <div className="flex flex-wrap gap-2">
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant={keamanan?.setupMfa?.metode === 'totp' ? 'primary' : 'secondary'}
                                                            processing={menyiapkanMfa}
                                                            onClick={() => mulaiSetupMfa('totp')}
                                                            className="rounded-full!"
                                                        >
                                                            Siapkan Aplikasi Authenticator (TOTP)
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant={keamanan?.setupMfa?.metode === 'email' ? 'primary' : 'secondary'}
                                                            processing={menyiapkanMfa}
                                                            onClick={() => mulaiSetupMfa('email')}
                                                            className="rounded-full!"
                                                        >
                                                            Siapkan Kode OTP Email
                                                        </Button>
                                                    </div>

                                                    {keamanan?.kabarKeamanan?.purpose === 'mfa_setup_otp' ? (
                                                        <p role="status" className="text-label font-semibold text-brand-ink">
                                                            {keamanan.kabarKeamanan.teks}
                                                        </p>
                                                    ) : null}

                                                    {keamanan?.setupMfa ? (
                                                        <form onSubmit={aktifkanMfa} className="space-y-4 rounded-kartu border border-subtle bg-surface-sunken/70 p-4" noValidate>
                                                            {keamanan.setupMfa.metode === 'totp' && keamanan.setupMfa.rahasia ? (
                                                                <div className="space-y-2">
                                                                    <p className="text-label font-semibold text-primary">Kunci rahasia Authenticator (Base32)</p>
                                                                    <div className="flex flex-wrap items-center gap-2">
                                                                        <code className="rounded-control border border-subtle bg-surface px-3 py-2 font-mono text-meta font-bold tracking-wider text-primary">
                                                                            {keamanan.setupMfa.rahasia}
                                                                        </code>
                                                                        <Button
                                                                            type="button"
                                                                            size="sm"
                                                                            variant="secondary"
                                                                            onClick={() => salinTeks(keamanan.setupMfa?.rahasia ?? '')}
                                                                            className="rounded-full!"
                                                                        >
                                                                            {salinBerhasil ? 'Disalin' : 'Salin kunci'}
                                                                        </Button>
                                                                    </div>
                                                                    <p className="text-label text-secondary">
                                                                        Buka Google Authenticator, Authy, atau 1Password, pilih Tambah Akun Manual (berbasis waktu / TOTP), masukkan kunci di atas.
                                                                    </p>
                                                                </div>
                                                            ) : null}

                                                            {keamanan.setupMfa.metode === 'totp' && !hasManualPassword ? (
                                                                <div className="space-y-2">
                                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                                        <p className="text-label text-secondary">
                                                                            Konfirmasi kepemilikan akun Google dengan kode OTP ke {keamanan.emailTersamar}.
                                                                        </p>
                                                                        <Button
                                                                            type="button"
                                                                            size="sm"
                                                                            variant="secondary"
                                                                            processing={mengirimOtpMfa}
                                                                            onClick={() => kirimOtpUntuk('mfa_setup_otp', undefined, setMengirimOtpMfa)}
                                                                            className="rounded-full!"
                                                                        >
                                                                            Kirim OTP email
                                                                        </Button>
                                                                    </div>
                                                                    <FormField
                                                                        id="mfa_enable_otp"
                                                                        name="otp_code"
                                                                        label="Kode OTP Email (6 digit)"
                                                                        inputMode="numeric"
                                                                        value={formEnableMfa.data.otp_code}
                                                                        onChange={(e) => formEnableMfa.setData('otp_code', e.target.value)}
                                                                        error={formEnableMfa.errors.otp_code}
                                                                    />
                                                                </div>
                                                            ) : hasManualPassword ? (
                                                                <IsianKataSandi
                                                                    id="mfa_enable_password"
                                                                    name="current_password"
                                                                    label="Konfirmasi Kata Sandi Saat Ini"
                                                                    autoComplete="current-password"
                                                                    value={formEnableMfa.data.current_password}
                                                                    onChange={(e) => formEnableMfa.setData('current_password', e.target.value)}
                                                                    error={formEnableMfa.errors.current_password}
                                                                />
                                                            ) : null}

                                                            <FormField
                                                                id="mfa_enable_code"
                                                                name="mfa_code"
                                                                label={keamanan.setupMfa.metode === 'totp' ? 'Kode 6 digit dari Aplikasi Authenticator' : 'Kode OTP 6 digit dari Email'}
                                                                inputMode="numeric"
                                                                autoComplete="one-time-code"
                                                                placeholder="Contoh: 123456"
                                                                value={formEnableMfa.data.mfa_code}
                                                                onChange={(e) => formEnableMfa.setData('mfa_code', e.target.value)}
                                                                error={formEnableMfa.errors.mfa_code}
                                                            />

                                                            <Button type="submit" processing={formEnableMfa.processing} className="rounded-full!">
                                                                Aktifkan Verifikasi 2 Langkah
                                                            </Button>
                                                        </form>
                                                    ) : null}
                                                </div>
                                            ) : (
                                                <form onSubmit={nonaktifkanMfa} className="space-y-4 rounded-kartu border border-subtle bg-surface-sunken/70 p-4" noValidate>
                                                    <p className="text-meta font-semibold text-primary">
                                                        MFA aktif ({keamanan.mfaMetode === 'email' ? 'Kode OTP Email' : 'Aplikasi Authenticator'}) · Sisa kode pemulihan: {keamanan.sisaKodePemulihan}
                                                    </p>

                                                    {hasManualPassword ? (
                                                        <IsianKataSandi
                                                            id="mfa_disable_password"
                                                            name="current_password"
                                                            label="Kata Sandi Saat Ini"
                                                            autoComplete="current-password"
                                                            value={formDisableMfa.data.current_password}
                                                            onChange={(e) => formDisableMfa.setData('current_password', e.target.value)}
                                                            error={formDisableMfa.errors.current_password}
                                                        />
                                                    ) : (
                                                        <div className="space-y-2">
                                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                                <p className="text-label text-secondary">
                                                                    Kirim kode OTP ke {keamanan.emailTersamar} untuk menonaktifkan MFA.
                                                                </p>
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    variant="secondary"
                                                                    processing={mengirimOtpMfa}
                                                                    onClick={() => kirimOtpUntuk('mfa_disable_otp', undefined, setMengirimOtpMfa)}
                                                                    className="rounded-full!"
                                                                >
                                                                    Kirim OTP email
                                                                </Button>
                                                            </div>
                                                            <FormField
                                                                id="mfa_disable_otp"
                                                                name="otp_code"
                                                                label="Kode OTP Email (6 digit)"
                                                                inputMode="numeric"
                                                                value={formDisableMfa.data.otp_code}
                                                                onChange={(e) => formDisableMfa.setData('otp_code', e.target.value)}
                                                                error={formDisableMfa.errors.otp_code}
                                                            />
                                                        </div>
                                                    )}

                                                    {keamanan.mfaMetode === 'totp' ? (
                                                        <FormField
                                                            id="mfa_disable_code"
                                                            name="mfa_code"
                                                            label="Kode Authenticator 6 digit atau Kode Pemulihan"
                                                            autoComplete="one-time-code"
                                                            value={formDisableMfa.data.mfa_code}
                                                            onChange={(e) => formDisableMfa.setData('mfa_code', e.target.value)}
                                                            error={formDisableMfa.errors.mfa_code}
                                                        />
                                                    ) : null}

                                                    <Button type="submit" variant="danger" processing={formDisableMfa.processing} className="rounded-full!">
                                                        Nonaktifkan Verifikasi 2 Langkah
                                                    </Button>
                                                </form>
                                            )}
                                        </div>
                                    </Card>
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

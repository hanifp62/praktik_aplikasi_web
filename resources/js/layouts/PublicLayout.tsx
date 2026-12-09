import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import { Lockup } from '@/components/brand/Lockup';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { JudulHalaman } from '@/components/ui/JudulHalaman';
import { LencanaDataContoh } from '@/components/ui/LencanaDataContoh';
import { ModalPasangMobile } from '@/components/ui/ModalPasangMobile';
import { Tautan } from '@/components/ui/Tautan';
import { ThemePicker } from '@/components/ui/ThemePicker';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { kelas } from '@/lib/kelas';
import { dashboard, login, register } from '@/routes';
import { simpan as simpanTema } from '@/routes/tema';
import type { PropsBersama } from '@/types';

export type HalamanPublikAktif = 'beranda' | 'jelajah' | 'data-resmi' | 'aplikasi-mobile';

interface PublicLayoutProps {
    aktif?: HalamanPublikAktif | null;
    children: ReactNode;
    modalTerbuka?: boolean;
    onUbahModal?: (terbuka: boolean) => void;
    lebarPenuh?: boolean;
    kaki?: ReactNode;
    tanpaKaki?: boolean;
    tanpaMain?: boolean;
}

const navPublik: Array<{ id: HalamanPublikAktif; label: string; href: string }> = [
    { id: 'beranda', label: 'Beranda', href: '/' },
    { id: 'jelajah', label: 'Jelajah', href: '/jelajah' },
    { id: 'data-resmi', label: 'Data resmi', href: '/data-resmi' },
    { id: 'aplikasi-mobile', label: 'Aplikasi Mobile', href: '/aplikasi-mobile' },
];

/**
 * Kerangka halaman publik sesuai prototipe Figma (W1-01..W1-07, W4-04):
 * bilah atas bersih dengan logo di kiri, 4 tautan bergaris bawah aktif di tengah,
 * pengalih tema ikon melingkar, tombol Masuk teks bersih, dan pil primer Pasang Mobile.
 */
export function PublicLayout({
    aktif = null,
    children,
    modalTerbuka,
    onUbahModal,
    lebarPenuh = false,
    kaki,
    tanpaKaki = false,
    tanpaMain = false,
}: PublicLayoutProps) {
    const { auth, demo, merek, tema } = usePage<PropsBersama>().props;
    const [menuTerbuka, setMenuTerbuka] = useState(false);
    const [modalLokal, setModalLokal] = useState(false);

    const bukaModal = modalTerbuka ?? modalLokal;
    const setBukaModal = (nilai: boolean) => {
        if (onUbahModal) {
            onUbahModal(nilai);
        } else {
            setModalLokal(nilai);
        }
    };

    const [sedangGelap, setSedangGelap] = useState<boolean>(() => {
        if (tema === 'dark') return true;
        if (tema === 'light') return false;
        return typeof window !== 'undefined' && Boolean(window.temaGelapAktif?.());
    });

    useEffect(() => {
        const perbarui = () => {
            if (tema === 'dark') {
                setSedangGelap(true);
            } else if (tema === 'light') {
                setSedangGelap(false);
            } else {
                setSedangGelap(typeof window !== 'undefined' && Boolean(window.temaGelapAktif?.()));
            }
        };
        perbarui();
        const media = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
        media?.addEventListener('change', perbarui);
        return () => media?.removeEventListener('change', perbarui);
    }, [tema]);

    const gantiTemaCepat = () => {
        const target = sedangGelap ? 'light' : 'dark';
        router.post(
            simpanTema.url(),
            { tema: target },
            {
                preserveScroll: true,
                onSuccess: () => window.terapkanTema?.(),
            },
        );
    };

    return (
        <div className="flex min-h-dvh flex-col bg-canvas text-primary">
            {!tanpaMain ? <JudulHalaman /> : null}
            <a
                href="#konten"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-surface focus:px-4 focus:py-2 focus:text-kecil focus:font-bold focus:text-primary focus:shadow-overlay"
            >
                Lewati ke isi utama
            </a>

            <header className="sticky top-0 z-30 border-b border-subtle bg-surface">
                <div
                    className={kelas(
                        'mx-auto grid h-17 grid-cols-[1fr_auto] items-center gap-4 px-4 sm:px-6 lg:grid-cols-[1fr_auto_1fr]',
                        lebarPenuh ? 'max-w-[1440px]' : 'max-w-[1360px]',
                    )}
                >
                    <div className="flex items-center gap-3">
                        <Lockup href="/" />
                        {demo ? <LencanaDataContoh /> : null}
                    </div>

                    <nav aria-label="Navigasi publik" className="hidden items-center justify-center gap-7 lg:flex">
                        {navPublik.map((item) => {
                            const terpilih = item.id === aktif;
                            return (
                                <Tautan
                                    key={item.id}
                                    href={item.href}
                                    aria-current={terpilih ? 'page' : undefined}
                                    className={kelas(
                                        'relative inline-flex min-h-11 items-center px-1 text-kecil transition-colors',
                                        terpilih ? 'font-bold text-brand-ink' : 'font-medium text-secondary hover:text-primary',
                                        fokusTerlihat,
                                    )}
                                >
                                    <span>{item.label}</span>
                                    {terpilih ? (
                                        <span aria-hidden="true" className="absolute inset-x-1 bottom-2 h-0.5 rounded-full bg-brand-700" />
                                    ) : null}
                                </Tautan>
                            );
                        })}
                    </nav>

                    <div className="flex items-center justify-end gap-2.5">
                        <button
                            type="button"
                            onClick={gantiTemaCepat}
                            aria-label={sedangGelap ? 'Beralih ke mode terang' : 'Beralih ke mode gelap AAA'}
                            title={sedangGelap ? 'Mode terang' : 'Mode gelap AAA'}
                            className={kelas(
                                'hidden min-h-11 min-w-11 items-center justify-center rounded-full border border-control bg-surface-sunken text-primary hover:bg-brand-100 hover:text-brand-900 sm:inline-flex',
                                fokusTerlihat,
                                umpanTekan,
                            )}
                        >
                            <Icon name={sedangGelap ? 'sun' : 'moon'} size={20} />
                        </button>

                        <div className="hidden items-center gap-2.5 sm:flex">
                            {auth.user ? (
                                <Tautan
                                    href={dashboard.url()}
                                    className={kelas(
                                        'inline-flex min-h-11 items-center justify-center rounded-full border border-control bg-surface px-4 text-kecil font-bold text-primary hover:bg-surface-sunken hover:text-brand-ink',
                                        fokusTerlihat,
                                        umpanTekan,
                                    )}
                                >
                                    Dasbor
                                </Tautan>
                            ) : (
                                <Tautan
                                    href={login.url()}
                                    className={kelas(
                                        'inline-flex min-h-11 items-center justify-center rounded-full border border-control bg-surface px-4 text-kecil font-bold text-primary hover:bg-surface-sunken hover:text-brand-ink',
                                        fokusTerlihat,
                                        umpanTekan,
                                    )}
                                >
                                    Masuk
                                </Tautan>
                            )}

                            <Button
                                variant="primary"
                                size="sm"
                                onClick={() => setBukaModal(true)}
                                className="shrink-0 rounded-full! px-5!"
                            >
                                {'Pasang\u00A0Mobile'}
                            </Button>
                        </div>

                        <button
                            type="button"
                            aria-expanded={menuTerbuka}
                            aria-controls="menu-publik-ponsel"
                            aria-label={menuTerbuka ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                            onClick={() => setMenuTerbuka((v) => !v)}
                            className={kelas(
                                'inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-control bg-surface text-primary hover:bg-surface-sunken lg:hidden',
                                fokusTerlihat,
                                umpanTekan,
                            )}
                        >
                            <Icon name={menuTerbuka ? 'x' : 'list'} size={20} />
                        </button>
                    </div>
                </div>

                {menuTerbuka ? (
                    <div id="menu-publik-ponsel" className="border-t border-subtle bg-surface px-4 py-3 lg:hidden">
                        <nav aria-label="Menu publik ponsel" className="flex flex-col gap-1">
                            {navPublik.map((item) => {
                                const terpilih = item.id === aktif;
                                return (
                                    <Link
                                        key={item.id}
                                        href={item.href}
                                        aria-current={terpilih ? 'page' : undefined}
                                        onClick={() => setMenuTerbuka(false)}
                                        className={kelas(
                                            'flex min-h-11 items-center rounded-tombol px-3 text-kecil',
                                            terpilih ? 'bg-brand-100 font-bold text-brand-900' : 'font-medium text-secondary hover:bg-surface-sunken hover:text-primary',
                                            fokusTerlihat,
                                        )}
                                    >
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </nav>
                        <div className="mt-3 flex flex-wrap gap-2 border-t border-subtle pt-3">
                            {auth.user ? (
                                <Button size="sm" href={dashboard.url()} className="flex-1 rounded-full!">
                                    Buka dasbor
                                </Button>
                            ) : (
                                <>
                                    <Button variant="secondary" size="sm" href={login.url()} className="flex-1 rounded-full!">
                                        Masuk
                                    </Button>
                                    <Button size="sm" href={register.url()} className="flex-1 rounded-full!">
                                        Daftar
                                    </Button>
                                </>
                            )}
                            <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => {
                                    setMenuTerbuka(false);
                                    setBukaModal(true);
                                }}
                                className="w-full rounded-full!"
                            >
                                Pasang Aplikasi Mobile
                            </Button>
                        </div>
                    </div>
                ) : null}
            </header>

            {tanpaMain ? (
                children
            ) : (
                <main id="konten" tabIndex={-1} className="flex-1 focus:outline-hidden">
                    {children}
                </main>
            )}

            {!tanpaKaki ? (
                <footer className="border-t border-subtle bg-surface">
                    <div
                        className={kelas(
                            'mx-auto flex flex-wrap items-start justify-between gap-6 px-4 py-8 text-kecil text-secondary sm:px-6',
                            lebarPenuh ? 'max-w-[1440px]' : 'max-w-[1360px]',
                        )}
                    >
                        <div className="max-w-md space-y-2">
                            <p className="font-bold text-primary">{merek.nama}</p>
                            <p className="text-meta text-secondary">
                                {merek.tagline} Sumber prakiraan cuaca wilayah: BMKG. Status resmi jalur mengikuti balai pengelola kawasan.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-meta">
                            {navPublik.map((item) => (
                                <Tautan
                                    key={item.id}
                                    href={item.href}
                                    className={kelas('inline-flex min-h-11 items-center text-secondary hover:text-primary hover:underline', fokusTerlihat)}
                                >
                                    {item.label}
                                </Tautan>
                            ))}
                            {!auth.user ? (
                                <Tautan href={login.url()} className={kelas('inline-flex min-h-11 items-center font-semibold text-brand-ink hover:underline', fokusTerlihat)}>
                                    Masuk
                                </Tautan>
                            ) : null}
                        </div>
                        {kaki ?? <ThemePicker compact />}
                    </div>
                </footer>
            ) : null}

            <ModalPasangMobile terbuka={bukaModal} onTutup={() => setBukaModal(false)} />
        </div>
    );
}

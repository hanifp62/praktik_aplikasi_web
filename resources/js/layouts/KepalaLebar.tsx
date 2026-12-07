import { router, usePage } from '@inertiajs/react';
import { useEffect, useState } from 'react';
import { Lockup } from '@/components/brand/Lockup';
import type { ItemTab } from '@/components/ui/BilahTab';
import { Icon } from '@/components/ui/Icon';
import { LencanaDataContoh } from '@/components/ui/LencanaDataContoh';
import { ModalPasangMobile } from '@/components/ui/ModalPasangMobile';
import { Tautan } from '@/components/ui/Tautan';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { kelas } from '@/lib/kelas';
import { dashboard } from '@/routes';
import { simpan as simpanTema } from '@/routes/tema';
import type { PropsBersama } from '@/types';
import { MenuAkun } from './MenuAkun';
import { TautanSimpanan } from './TautanSimpanan';

/**
 * Navigasi segmen layar lebar sesuai prototipe Figma (W2/W3) dan kontrak spec v3:
 * lima tab yang sama dengan bilah tab ponsel, ikon 20 px berdampingan dengan label,
 * dan garis bawah aktif merek tanpa kotak latar berat.
 */
function NavigasiSegmen({ item }: { item: ReadonlyArray<ItemTab> }) {
    return (
        <nav aria-label="Navigasi utama" className="shrink-0">
            <ul className="flex items-center gap-1 xl:gap-2">
                {item.map((t) => (
                    <li key={t.label}>
                        <Tautan
                            href={t.href}
                            aria-current={t.aktif ? 'page' : undefined}
                            className={kelas(
                                'relative flex min-h-11 items-center gap-2 rounded-control px-3 text-kecil transition-colors xl:px-3.5',
                                fokusTerlihat,
                                t.aktif
                                    ? 'font-bold text-brand-ink'
                                    : 'font-medium text-secondary hover:bg-surface-sunken hover:text-primary',
                            )}
                        >
                            <Icon name={t.ikon} size={20} isi={t.aktif} />
                            <span>{t.label}</span>
                            {t.aktif ? (
                                <span aria-hidden="true" className="absolute inset-x-3 bottom-1.5 h-0.5 rounded-full bg-brand-700" />
                            ) : null}
                        </Tautan>
                    </li>
                ))}
            </ul>
        </nav>
    );
}

/**
 * Header layar lebar 68 px sesuai prototipe Figma (W2/W3): lockup di kiri,
 * navigasi lima tab bersih di tengah, lalu pil GPS Mobile (PWA), pengalih tema
 * ikon bulan/matahari melingkar, Simpanan, dan menu avatar bulat.
 */
export function KepalaLebar({ item }: { item: ReadonlyArray<ItemTab> }) {
    const { tema } = usePage<PropsBersama>().props;
    const [modalPasang, setModalPasang] = useState(false);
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
        <>
            <header data-kepala-lebar="" className="sticky top-0 z-30 hidden h-17 items-center gap-6 border-b border-subtle bg-surface px-6 lg:flex">
                <div className="flex flex-1 items-center gap-3">
                    <Lockup href={dashboard.url()} />
                    <LencanaDataContoh />
                </div>
                <NavigasiSegmen item={item} />
                <div className="flex flex-1 items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={() => setModalPasang(true)}
                        className={kelas(
                            'hidden min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-brand-100 px-3.5 text-meta font-bold text-brand-900 hover:bg-brand-200 xl:inline-flex',
                            fokusTerlihat,
                            umpanTekan,
                        )}
                    >
                        <Icon name="device-mobile" size={16} />
                        <span>{'GPS\u00A0Mobile'}</span>
                    </button>
                    <button
                        type="button"
                        onClick={gantiTemaCepat}
                        aria-label={sedangGelap ? 'Beralih ke mode terang' : 'Beralih ke mode gelap AAA'}
                        title={sedangGelap ? 'Mode terang' : 'Mode gelap AAA'}
                        className={kelas(
                            'inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full bg-surface-sunken text-primary hover:bg-brand-100 hover:text-brand-900',
                            fokusTerlihat,
                            umpanTekan,
                        )}
                    >
                        <Icon name={sedangGelap ? 'sun' : 'moon'} size={20} />
                    </button>
                    <TautanSimpanan ringkas />
                    <MenuAkun />
                </div>
            </header>
            <ModalPasangMobile terbuka={modalPasang} onTutup={() => setModalPasang(false)} />
        </>
    );
}

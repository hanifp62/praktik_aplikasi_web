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
 * Navigasi segmen layar lebar (spec v3 bagian 5.2 & Figma W2/W3): lima tab yang sama
 * dengan bilah tab ponsel, ikon 20 px dan label 14 px. Tab aktif ditandai permukaan
 * terangkat, garis, tebal huruf, ikon varian isi, dan aria-current (WCAG 1.4.1).
 */
function NavigasiSegmen({ item }: { item: ReadonlyArray<ItemTab> }) {
    return (
        <nav aria-label="Navigasi utama" className="shrink-0">
            <ul className="flex gap-1 rounded-tombol bg-surface-sunken p-1">
                {item.map((t) => (
                    <li key={t.label}>
                        <Tautan
                            href={t.href}
                            aria-current={t.aktif ? 'page' : undefined}
                            className={kelas(
                                'flex min-h-11 items-center gap-2 rounded-control border px-3 text-kecil xl:px-4',
                                fokusTerlihat,
                                t.aktif
                                    ? 'border-control bg-surface font-bold text-brand-ink'
                                    : 'border-transparent font-semibold text-secondary hover:bg-surface hover:text-primary',
                            )}
                        >
                            <Icon name={t.ikon} size={20} isi={t.aktif} />
                            <span>{t.label}</span>
                        </Tautan>
                    </li>
                ))}
            </ul>
        </nav>
    );
}

/**
 * Header layar lebar 68 px (DK-33; spec v3 bagian 5.2; Figma W2/W3): lockup di kiri,
 * navigasi segmen lima tab di tengah, lalu tombol cepat GPS Mobile (PWA), pengalih tema
 * instan Terang/Gelap, lencana Data contoh, Simpanan dengan hitungannya, dan menu avatar.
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
                <div className="flex flex-1 items-center">
                    <Lockup href={dashboard.url()} />
                </div>
                <NavigasiSegmen item={item} />
                <div className="flex flex-1 items-center justify-end gap-2">
                    <LencanaDataContoh />
                    <button
                        type="button"
                        onClick={() => setModalPasang(true)}
                        className={kelas(
                            'hidden min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-subtle bg-brand-100 px-3.5 text-meta font-bold text-brand-900 hover:border-control xl:inline-flex',
                            fokusTerlihat,
                            umpanTekan,
                        )}
                    >
                        <Icon name="pos" size={16} />
                        <span>{'GPS\u00A0Mobile'}</span>
                    </button>
                    <button
                        type="button"
                        onClick={gantiTemaCepat}
                        aria-label={sedangGelap ? 'Beralih ke tema terang' : 'Beralih ke tema gelap'}
                        className={kelas(
                            'inline-flex min-h-11 shrink-0 items-center rounded-full border border-control bg-surface px-3 text-meta font-semibold text-primary hover:bg-surface-sunken',
                            fokusTerlihat,
                            umpanTekan,
                        )}
                    >
                        {sedangGelap ? 'Terang' : 'Gelap'}
                    </button>
                    <TautanSimpanan ringkas />
                    <MenuAkun />
                </div>
            </header>
            <ModalPasangMobile terbuka={modalPasang} onTutup={() => setModalPasang(false)} />
        </>
    );
}

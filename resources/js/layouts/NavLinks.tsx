import type { ItemTab } from '@/components/ui/BilahTab';
import { Tautan } from '@/components/ui/Tautan';
import type { ReactNode } from 'react';
import { dashboard, progress } from '@/routes';
import { compare as trailsCompare, index as trailsIndex } from '@/routes/trails';

/**
 * Empat tab navigasi Web Desktop sesuai prototipe Figma (W2-01..W4-05):
 * Beranda, Jelajah & peta, Riwayat & progres, dan Bandingkan (N).
 * Fitur lapangan/GPS hidup di Aplikasi Mobile terpisah (`/mobile` dan Expo Native `mobile/`),
 * sedangkan profil dibuka dari avatar kanan atas.
 */
export const permukaan = [
    {
        kunci: 'beranda',
        label: 'Beranda',
        ikon: 'house' as const,
        href: dashboard.url(),
        aktif: (p: string) =>
            p === '/dashboard'
            || p.startsWith('/kabar')
            || p.startsWith('/trips')
            || p.startsWith('/goals')
            || p.startsWith('/recommendations'),
    },
    {
        kunci: 'jelajah',
        label: 'Jelajah & peta',
        ikon: 'map-trifold' as const,
        href: trailsIndex.url(),
        aktif: (p: string) =>
            ((p === '/trails' || p.startsWith('/trails/')) && !p.startsWith('/trails/compare'))
            || p.startsWith('/mountains/'),
    },
    {
        kunci: 'progres',
        label: 'Riwayat & progres',
        ikon: 'chart-line-up' as const,
        href: progress.url(),
        aktif: (p: string) => p.startsWith('/progres') || p.startsWith('/history') || p.startsWith('/reports'),
    },
    {
        kunci: 'bandingkan',
        label: 'Bandingkan',
        ikon: 'bookmark-simple' as const,
        href: trailsCompare.url(),
        aktif: (p: string) => p.startsWith('/trails/compare'),
    },
];

/**
 * Satu sumber daftar tab untuk header Web Desktop dan bilah tab layar sempit.
 * Tab keempat menampilkan jumlah jalur yang dibandingkan (`Bandingkan (3)`) bila ada simpanan.
 */
export function itemTab(jalur: string, jumlahSimpanan?: number | null): ItemTab[] {
    const hitungBanding = jumlahSimpanan !== null && jumlahSimpanan !== undefined && jumlahSimpanan > 0 ? Math.min(jumlahSimpanan, 3) : 0;

    return permukaan.map((p) => ({
        label: p.kunci === 'bandingkan' && hitungBanding > 0 ? `${p.label} (${hitungBanding})` : p.label,
        href: p.href,
        ikon: p.ikon,
        aktif: p.aktif(jalur),
    }));
}

/** Baris menu akun: 44 px, cincin fokus di dalam karena barisnya selebar menu. */
export const tombolMenu =
    'flex min-h-11 w-full items-center rounded-control px-3 py-2 text-start text-kecil font-semibold text-primary hover:bg-surface-sunken focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600';

export function TautanMenu({ href, children }: { href: string; children: ReactNode }) {
    return (
        <Tautan href={href} className={tombolMenu}>
            {children}
        </Tautan>
    );
}

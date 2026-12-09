/**
 * Pemetaan aset foto gunung lokal (public/images/gunung/*.webp) untuk memastikan
 * seluruh tampilan publik dan ruang kerja selaras dengan prototipe Figma tanpa
 * memuat media pihak ketiga dan tetap mendahulukan foto resmi berlisensi (R-017).
 */
export const MEDIA_STATIS = {
    petaSatelit: '/images/gunung/satelit-peta.webp',
    hutanGelap: '/images/gunung/hutan-gelap.webp',
    loginHutan: '/images/gunung/gede-hutan.webp',
    kawahSatelit: '/images/gunung/kawah-satelit.webp',
    heroPrau: '/images/gunung/prau.webp',
} as const;

export function fotoGunung(slugAtauNama?: string | null, fotoResmi?: string | null): string {
    if (fotoResmi && fotoResmi.trim() !== '') {
        return fotoResmi;
    }

    const teks = (slugAtauNama ?? '').toLowerCase();

    if (teks.includes('prau') || teks.includes('merbabu') || teks.includes('lawu')) return '/images/gunung/prau.webp';
    if (teks.includes('andong') || teks.includes('ungaran')) return '/images/gunung/andong.webp';
    if (teks.includes('papandayan') || teks.includes('sibayak') || teks.includes('raung')) return '/images/gunung/papandayan.webp';
    if (teks.includes('pangrango') || teks.includes('salak') || teks.includes('halau') || teks.includes('binaiya')) return '/images/gunung/gede-hutan.webp';
    if (teks.includes('gede') || teks.includes('latimojong') || teks.includes('kerinci')) return '/images/gunung/gede.webp';
    if (teks.includes('batur') || teks.includes('agung') || teks.includes('sumbing') || teks.includes('sindoro')) return '/images/gunung/batur.webp';
    if (teks.includes('rinjani') || teks.includes('semeru') || teks.includes('slamet') || teks.includes('arjuno')) return '/images/gunung/kawah-satelit.webp';

    return '/images/gunung/andong.webp';
}

export function galeriGunung(slugAtauNama?: string | null, fotoResmi?: string | null): [string, string, string] {
    const utama = fotoGunung(slugAtauNama, fotoResmi);
    const teks = (slugAtauNama ?? '').toLowerCase();

    const atas = teks.includes('rinjani') ? '/images/gunung/batur.webp' : '/images/gunung/kawah-satelit.webp';
    const bawah = teks.includes('prau') ? '/images/gunung/andong.webp' : '/images/gunung/prau.webp';

    return [utama, atas, bawah];
}

export function koordinatPetaGunung(slugAtauNama?: string | null): { x: number; y: number } {
    const teks = (slugAtauNama ?? '').toLowerCase();

    if (teks.includes('andong')) return { x: 34, y: 31 };
    if (teks.includes('prau')) return { x: 64, y: 42 };
    if (teks.includes('papandayan')) return { x: 47, y: 61 };
    if (teks.includes('gede')) return { x: 70, y: 71 };
    if (teks.includes('pangrango')) return { x: 56, y: 24 };
    if (teks.includes('batur')) return { x: 78, y: 55 };
    if (teks.includes('rinjani')) return { x: 25, y: 52 };
    if (teks.includes('batu')) return { x: 42, y: 44 };

    return { x: 50, y: 48 };
}

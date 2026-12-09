import { kelas } from '@/lib/kelas';

export interface TitikElevasiRingkas {
    km: number;
    m: number;
}

interface VisualGunungProps {
    judul: string;
    subjudul?: string;
    lencana?: string;
    profil?: TitikElevasiRingkas[] | null;
    fotoUrl?: string | null;
    fotoAlt?: string | null;
    fotoAtribusi?: string | null;
    rasio?: 'hero' | 'kartu' | 'ringkas';
    className?: string;
}

function hashSeed(teks: string): number {
    let h = 2166136261;
    for (let i = 0; i < teks.length; i += 1) {
        h ^= teks.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
}

function pathDariProfil(
    profil: TitikElevasiRingkas[] | null | undefined,
    seed: number,
): { garis: string; area: string; awalY: number; akhirY: number; puncakX: number; puncakY: number } {
    if (profil && profil.length >= 2) {
        const minM = Math.min(...profil.map((p) => p.m));
        const maxM = Math.max(...profil.map((p) => p.m));
        const rentang = Math.max(maxM - minM, 1);
        const titik = profil.map((p, idx) => {
            const x = 24 + (idx / (profil.length - 1)) * 352;
            const y = 178 - ((p.m - minM) / rentang) * 116;
            return { x, y };
        });
        const pertama = titik[0];
        const terakhir = titik[titik.length - 1];
        if (pertama && terakhir) {
            const puncak = titik.reduce((a, b) => (b.y < a.y ? b : a), pertama);
            const d = titik.map((t, i) => `${i === 0 ? 'M' : 'L'} ${t.x.toFixed(1)} ${t.y.toFixed(1)}`).join(' ');
            const area = `${d} L 376 220 L 24 220 Z`;
            return { garis: d, area, awalY: pertama.y, akhirY: terakhir.y, puncakX: puncak.x, puncakY: puncak.y };
        }
    }

    const p1 = 156 - (seed % 26);
    const p2 = 122 - ((seed >> 3) % 28);
    const p3 = 82 - ((seed >> 6) % 22);
    const p4 = 104 - ((seed >> 9) % 20);
    const garis = `M 24 186 L 98 ${p1} L 176 ${p2} L 258 ${p3} L 326 ${p4} L 376 138`;
    const area = `${garis} L 376 220 L 24 220 Z`;
    return { garis, area, awalY: 186, akhirY: 138, puncakX: 258, puncakY: p3 };
}

/**
 * Visual jalur gunung editorial berhosting sendiri (R-017): memakai foto gunung
 * berlisensi bila tersedia, dan jatuh ke komposisi kontur topografi plus garis rute
 * berpos yang dibangun dari profil elevasi nyata. Nol permintaan aset luar (CSP ketat).
 */
export function VisualGunung({
    judul,
    subjudul,
    lencana,
    profil,
    fotoUrl,
    fotoAlt,
    fotoAtribusi,
    rasio = 'kartu',
    className,
}: VisualGunungProps) {
    const seed = hashSeed(`${judul}-${subjudul ?? ''}`);
    const bentuk = pathDariProfil(profil, seed);
    const kelasTinggi = rasio === 'hero' ? 'aspect-[16/11]' : rasio === 'ringkas' ? 'aspect-[4/3]' : 'aspect-[16/10]';

    if (fotoUrl) {
        return (
            <figure className={kelas('relative overflow-hidden rounded-kartu border border-subtle bg-surface-sunken', kelasTinggi, className)}>
                <img src={fotoUrl} alt={fotoAlt ?? judul} decoding="async" className="h-full w-full object-cover" />
                {lencana ? (
                    <span className="absolute left-3 top-3 inline-flex items-center rounded-full bg-surface/95 px-2.5 py-1 text-label font-bold text-primary shadow-overlay">
                        {lencana}
                    </span>
                ) : null}
                {fotoAtribusi ? (
                    <figcaption className="absolute bottom-2 right-2 max-w-[85%] rounded-control bg-surface/95 px-2.5 py-1 text-label text-secondary shadow-overlay">
                        {fotoAtribusi}
                    </figcaption>
                ) : null}
            </figure>
        );
    }

    return (
        <div
            className={kelas(
                'relative overflow-hidden rounded-kartu border border-subtle bg-brand-50',
                kelasTinggi,
                className,
            )}
        >
            <svg
                viewBox="0 0 400 220"
                preserveAspectRatio="xMidYMid slice"
                aria-hidden="true"
                className="h-full w-full"
            >
                <rect width="400" height="220" className="fill-brand-50" />
                <g fill="none" strokeWidth="1" className="stroke-brand-200/80">
                    <path d="M -20 56 Q 110 18 220 48 T 420 34" />
                    <path d="M -20 94 Q 100 58 214 86 T 420 70" />
                    <path d="M -20 132 Q 112 104 226 128 T 420 112" />
                    <path d="M -20 172 Q 130 144 242 164 T 420 152" />
                </g>
                <path d={bentuk.area} className="fill-brand-100/85" />
                <path
                    d={bentuk.garis}
                    fill="none"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="stroke-brand-ink"
                />
                <circle cx={24} cy={bentuk.awalY} r={5} className="fill-surface stroke-brand-ink" strokeWidth="2.5" />
                <circle cx={bentuk.puncakX} cy={bentuk.puncakY} r={7} className="fill-aksen-pos stroke-brand-ink" strokeWidth="2.5" />
                <circle cx={376} cy={bentuk.akhirY} r={4.5} className="fill-surface stroke-brand-ink" strokeWidth="2.5" />
            </svg>
            {lencana ? (
                <span className="absolute left-3 top-3 inline-flex items-center rounded-full border border-subtle bg-surface/95 px-2.5 py-1 text-label font-bold text-primary">
                    {lencana}
                </span>
            ) : null}
            {rasio === 'hero' ? (
                <div className="absolute inset-x-3 bottom-3 rounded-tombol border border-subtle bg-surface/95 px-3.5 py-2.5 shadow-overlay">
                    <p className="text-label font-bold text-brand-ink">{subjudul ?? 'Jalur terverifikasi Indonesia'}</p>
                    <p className="mt-0.5 text-kecil font-bold text-primary">{judul}</p>
                </div>
            ) : null}
        </div>
    );
}

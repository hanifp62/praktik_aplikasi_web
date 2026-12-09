import type { SVGProps } from 'react';

interface MarkProps extends Omit<SVGProps<SVGSVGElement>, 'viewBox'> {
    size?: 'l' | 's';
    /** Tampilkan sebagai lencana penuh latar hijau rimba + garis emas sesuai prototipe Figma. */
    lencana?: boolean;
    label?: string;
}

/**
 * Tanda merek Memount sesuai prototipe Figma: puncak kembar geometris membentuk huruf M
 * bergaris ganda, jalur pendakian berliku (kurva S) menuju pelana tengah, dan cincin
 * penanda puncak di kanan atas, bernuansa emas hangat di atas latar hijau rimba gelap.
 */
export function Mark({ size = 'l', lencana = false, label, className, ...rest }: MarkProps) {
    const kecil = size === 's';
    const warnaGaris = lencana ? '#C8AE6B' : 'currentColor';

    return (
        <svg
            viewBox="0 0 64 64"
            fill="none"
            role={label ? 'img' : undefined}
            aria-hidden={label ? undefined : true}
            className={['shrink-0', className].filter(Boolean).join(' ')}
            {...rest}
        >
            {label ? <title>{label}</title> : null}
            {lencana ? (
                <>
                    <defs>
                        <linearGradient id="memount-badge-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                            <stop offset="0%" stopColor="#173824" />
                            <stop offset="100%" stopColor="#0D2115" />
                        </linearGradient>
                    </defs>
                    <rect width="64" height="64" rx="14" fill="url(#memount-badge-bg)" />
                </>
            ) : null}

            <g
                stroke={warnaGaris}
                strokeWidth={kecil ? 2.6 : 2.15}
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                {/* Kontur luar puncak kembar M */}
                <path d="M12.5 49 L24.5 17.5 L32 33.5 L39.5 17.5 L51.5 49" />
                {/* Sayap dasar kiri & kanan */}
                <path d="M12.5 49 L24.5 49" />
                <path d="M39.5 49 L51.5 49" />
                {/* Kontur dalam puncak kiri & kanan (garis ganda geometris) */}
                <path d="M18.5 49 L24.5 31.5 L27.8 36.2" />
                <path d="M45.5 49 L39.5 31.5 L35.8 37.2" />
                {/* Jalur pendakian berliku (kurva S) naik dari lembah ke pelana tengah */}
                <path d="M24.5 49 C33.2 48.2 33.6 43.4 28.8 41.2 C24.6 39.2 25.4 35.0 32 33.5" />
                <path d="M39.5 49 C40.2 45.2 37.8 41.8 33.8 39.8 C30.8 38.2 31.2 35.8 34.8 34.4" />
                {/* Cincin puncak/matahari di sisi kanan atas */}
                <circle cx="46.2" cy="18.8" r={kecil ? 2.8 : 2.5} />
            </g>
        </svg>
    );
}

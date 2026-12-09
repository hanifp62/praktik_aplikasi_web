import { usePage } from '@inertiajs/react';
import { Tautan } from '@/components/ui/Tautan';
import type { PropsBersama } from '@/types';
import { Mark } from './Mark';

interface LockupProps {
    href?: string;
    size?: 'md' | 'lg';
    className?: string;
}

/**
 * Lockup Memount sesuai prototipe Figma: lencana hijau rimba bergaris puncak M emas
 * diikuti wordmark MEMOUNT kapital tebal.
 */
export function Lockup({ href, size = 'md', className }: LockupProps) {
    const { merek } = usePage<PropsBersama>().props;

    const [ukuranIkon, huruf, jarak] =
        size === 'lg'
            ? ['h-11 w-11', 'text-2xl tracking-[0.06em]', 'gap-3']
            : ['h-9 w-9', 'text-[1.0625rem] tracking-[0.05em]', 'gap-2.5'];

    const isi = (
        <>
            <Mark lencana className={ukuranIkon} />
            <span className={`font-sans font-extrabold uppercase leading-none text-logo-type ${huruf}`}>{merek.nama}</span>
        </>
    );

    const dasar = `inline-flex min-h-11 items-center ${jarak} ${className ?? ''}`;

    if (href) {
        return (
            <Tautan
                href={href}
                className={`${dasar} rounded-xs focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2`}
            >
                {isi}
            </Tautan>
        );
    }

    return <span className={dasar}>{isi}</span>;
}

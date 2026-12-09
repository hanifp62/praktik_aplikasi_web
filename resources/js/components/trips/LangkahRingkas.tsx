import { Tautan } from '@/components/ui/Tautan';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { kelas } from '@/lib/kelas';

export type KunciLangkah = 'jalur' | 'rencana' | 'persiapan' | 'kesiapan';

const urutan: ReadonlyArray<{ kunci: KunciLangkah; judul: string }> = [
    { kunci: 'jalur', judul: 'Jalur' },
    { kunci: 'rencana', judul: 'Rencana' },
    { kunci: 'persiapan', judul: 'Persiapan' },
    { kunci: 'kesiapan', judul: 'Cek' },
];

interface LangkahRingkasProps {
    /** Langkah halaman ini; diberi aria-current="step". */
    kini: KunciLangkah;
    /** Tujuan tiap langkah yang dapat dibuka dari halaman ini; tanpa tujuan, langkah hanya teks. */
    tautan?: Partial<Record<KunciLangkah, string>>;
}

/**
 * Empat langkah yang sama dengan ruang kerja trip, sebagai bilah tab ringkas di atas halaman
 * Rencanakan, Persiapan, dan Cek. Langkah halaman ini ditandai garis merek, latar kartu, dan
 * aria-current; langkah bertautan tampil jelas sebagai tombol bertepi yang dapat diklik.
 */
export function LangkahRingkas({ kini, tautan = {} }: LangkahRingkasProps) {
    return (
        <nav aria-label="Langkah trip" className="mb-4">
            <ol className="grid grid-cols-2 gap-1.5 rounded-kartu border border-subtle bg-surface-sunken p-1.5 sm:grid-cols-4">
                {urutan.map((l) => {
                    const aktif = l.kunci === kini;
                    const href = aktif ? undefined : tautan[l.kunci];
                    const dasar = 'flex min-h-11 items-center justify-center wrap-break-word rounded-tombol border px-2 py-1.5 text-center text-kecil';

                    return (
                        <li key={l.kunci} aria-current={aktif ? 'step' : undefined} className="min-w-0">
                            {href ? (
                                <Tautan
                                    href={href}
                                    className={kelas(
                                        dasar,
                                        'border-control bg-surface font-bold text-brand-ink hover:bg-brand-100 hover:text-brand-900',
                                        fokusTerlihat,
                                        umpanTekan,
                                    )}
                                >
                                    {l.judul}
                                </Tautan>
                            ) : (
                                <span
                                    className={kelas(
                                        dasar,
                                        aktif
                                            ? 'border-brand-700 bg-brand-100 font-bold text-brand-900'
                                            : 'border-transparent bg-transparent font-semibold text-secondary',
                                    )}
                                >
                                    {l.judul}
                                </span>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
}

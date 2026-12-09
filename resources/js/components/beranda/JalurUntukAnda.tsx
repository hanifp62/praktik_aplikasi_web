import { LabelKecocokan } from '@/components/trails/LabelKecocokan';
import { fokusTerlihat } from '@/components/ui/gaya';
import { Tautan } from '@/components/ui/Tautan';
import { kelas } from '@/lib/kelas';
import { fotoGunung } from '@/lib/mediaGunung';
import { onboarding } from '@/routes';
import { index as trailsIndex } from '@/routes/trails';
import type { JalurLainData } from './types';

/**
 * "Cocok untuk Anda" sesuai prototipe Figma (W2-01 & W3-01):
 * daftar ringkas dengan thumbnail kotak 44px, judul + jarak & tanjakan, dan pil Route Fit di kanan.
 */
export function JalurUntukAnda({ data }: { data: JalurLainData }) {
    return (
        <section aria-labelledby="jalur-lain" className="overflow-x-clip rounded-utama border border-subtle bg-surface p-5">
            <div className="flex items-center justify-between gap-2">
                <h2 id="jalur-lain" className="text-kecil font-extrabold text-primary">
                    Cocok untuk Anda
                </h2>
                <Tautan
                    href={trailsIndex.url()}
                    className={kelas('inline-flex min-h-11 items-center text-meta font-bold text-brand-ink hover:underline', fokusTerlihat)}
                >
                    Semua
                </Tautan>
            </div>

            {data.tanpaProfil ? (
                <div className="mt-2 space-y-2">
                    <p className="text-meta text-secondary">Jalur dinilai menurut profil pendaki Anda.</p>
                    <Tautan href={onboarding.url()} className={kelas('inline-flex min-h-11 items-center text-kecil font-bold text-brand-ink hover:underline', fokusTerlihat)}>
                        Isi profil pendaki
                    </Tautan>
                </div>
            ) : data.jalur.length === 0 ? (
                <div className="mt-2 space-y-2">
                    <p className="text-meta text-secondary">Jelajah memuat seluruh jalur terbit beserta penilaiannya.</p>
                    <Tautan href={trailsIndex.url()} className={kelas('inline-flex min-h-11 items-center text-kecil font-bold text-brand-ink hover:underline', fokusTerlihat)}>
                        Buka Jelajah &amp; peta
                    </Tautan>
                </div>
            ) : (
                <ul className="mt-2 divide-y divide-subtle">
                    {data.jalur.slice(0, 3).map((j) => (
                        <li key={j.id} className="py-2.5 first:pt-1 last:pb-0">
                            <Tautan
                                href={j.url}
                                className={kelas(
                                    'flex min-h-11 items-center gap-3 rounded-control transition-colors hover:bg-surface-sunken/70',
                                    fokusTerlihat,
                                )}
                            >
                                <img
                                    src={fotoGunung(`${j.name} ${j.mountain ?? ''}`)}
                                    alt=""
                                    aria-hidden="true"
                                    className="size-11 shrink-0 rounded-control object-cover"
                                />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-meta font-extrabold text-primary">{j.name}</p>
                                    <p data-angka="" className="mt-0.5 truncate text-label text-muted">
                                        {[j.jarak !== '-' ? j.jarak : null, j.tanjakan !== '-' ? `↑${j.tanjakan}` : null].filter(Boolean).join(' · ')}
                                    </p>
                                </div>
                                {j.fit ? (
                                    <div className="shrink-0">
                                        <LabelKecocokan nilai={j.fit.label} label={j.fit.labelText} />
                                    </div>
                                ) : null}
                            </Tautan>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

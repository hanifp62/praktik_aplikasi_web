import { AngkaRingkas } from '@/components/trails/AngkaRingkas';
import { LabelKecocokan } from '@/components/trails/LabelKecocokan';
import { fokusTerlihat } from '@/components/ui/gaya';
import { Tautan } from '@/components/ui/Tautan';
import { kelas } from '@/lib/kelas';
import { fotoGunung } from '@/lib/mediaGunung';
import { onboarding } from '@/routes';
import { index as trailsIndex } from '@/routes/trails';
import type { JalurLainData } from './types';

const tautanTeks = kelas('inline-flex min-h-11 items-center text-kecil font-bold text-brand-ink hover:underline', fokusTerlihat);

/**
 * "Cocok untuk Anda" / "Jalur lain untuk Anda" (Figma W2-01, spec v3 bagian 6.1):
 * kartu putih ringkas berisi daftar jalur dengan thumbnail foto gunung, metrik utama,
 * alasan singkat, dan lencana Route Fit tanpa skor persen (R-005).
 */
export function JalurUntukAnda({ data }: { data: JalurLainData }) {
    return (
        <section aria-labelledby="jalur-lain" className="overflow-x-clip rounded-utama border border-subtle bg-surface p-5">
            <div className="flex items-center justify-between gap-2">
                <h2 id="jalur-lain" className="text-subjudul font-extrabold text-primary">
                    Cocok untuk Anda
                </h2>
                <Tautan href={trailsIndex.url()} className="inline-flex min-h-11 items-center text-meta font-bold text-brand-ink hover:underline">
                    Semua
                </Tautan>
            </div>

            {data.tanpaProfil ? (
                <div className="mt-2">
                    <p className="text-kecil text-secondary">Jalur dinilai menurut profil pendaki Anda, dan profilnya belum terisi.</p>
                    <Tautan href={onboarding.url()} className={tautanTeks}>
                        Isi profil pendaki
                    </Tautan>
                </div>
            ) : data.jalur.length === 0 ? (
                <div className="mt-2">
                    <p className="text-kecil text-secondary">
                        Belum ada jalur lain yang dapat ditawarkan untuk profil Anda. Jelajah memuat semua jalur terbit beserta penilaiannya.
                    </p>
                    <Tautan href={trailsIndex.url()} className={tautanTeks}>
                        Buka Jelajah
                    </Tautan>
                </div>
            ) : (
                <ul className="relative -mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:flex-col lg:divide-y lg:divide-subtle lg:gap-0 lg:overflow-visible lg:px-0 lg:pb-0">
                    {data.jalur.map((j) => (
                        <li key={j.id} className="w-68 shrink-0 snap-start lg:w-auto lg:py-3 lg:first:pt-1 lg:last:pb-0">
                            <article aria-labelledby={`jalur-lain-${j.id}`} className="flex items-start gap-3">
                                <img
                                    src={fotoGunung(`${j.name} ${j.mountain ?? ''}`)}
                                    alt=""
                                    aria-hidden="true"
                                    className="size-14 shrink-0 rounded-control object-cover"
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <h3 id={`jalur-lain-${j.id}`} className="wrap-break-word text-kecil font-extrabold text-primary">
                                            <Tautan href={j.url} className={kelas('rounded-xs hover:text-brand-ink hover:underline', fokusTerlihat)}>
                                                {j.name}
                                            </Tautan>
                                        </h3>
                                    </div>
                                    <AngkaRingkas jalur={j} className="mt-0.5 text-label text-muted" />
                                    {j.fit ? (
                                        <div className="mt-1.5">
                                            <LabelKecocokan nilai={j.fit.label} label={j.fit.labelText} />
                                        </div>
                                    ) : null}
                                </div>
                            </article>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

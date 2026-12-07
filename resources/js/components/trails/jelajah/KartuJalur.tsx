import { useId, useState } from 'react';
import { BarisStatus } from '@/components/trails/BarisStatus';
import { GarisProfil } from '@/components/trails/GarisProfil';
import { LabelKecocokan } from '@/components/trails/LabelKecocokan';
import { TombolSimpan } from '@/components/trails/TombolSimpan';
import type { KartuJalur as DataKartu } from '@/components/trails/types';
import { fokusTerlihat } from '@/components/ui/gaya';
import { Icon } from '@/components/ui/Icon';
import { Tautan } from '@/components/ui/Tautan';
import type { LayananKerangka } from '@/layouts/Kerangka';
import { kelas } from '@/lib/kelas';
import { fotoGunung } from '@/lib/mediaGunung';
import { fit as ruteKecocokan } from '@/routes/trails';

interface KartuJalurProps {
    jalur: DataKartu;
    kataBelumDinilai: string;
    disorot?: boolean;
    tampilkanToast: LayananKerangka['tampilkanToast'];
}

/**
 * Kartu jalur Jelajah sesuai prototipe Figma (W2-02) dengan tetap menjaga urutan
 * pengungkapan PRD §89 dan kontrak TrailCardTest: foto gunung ringkas di samping
 * informasi jalur, label kecocokan, judul tautan kartu penuh, 3 angka, garis profil,
 * alasan kecocokan, status resmi, serta panel "Kenapa?".
 */
export function KartuJalur({ jalur, kataBelumDinilai, disorot = false, tampilkanToast }: KartuJalurProps) {
    const [terbuka, setTerbuka] = useState(false);
    const idAlasan = useId();
    const fit = jalur.fit;
    const layak = fit === null || fit.layak;
    const foto = fotoGunung(`${jalur.slug} ${jalur.mountain}`);

    return (
        <article
            id={`jalur-${jalur.id}`}
            className={kelas(
                'group relative rounded-utama border bg-surface p-4 transition-colors duration-sentuh',
                disorot ? 'border-brand-ink bg-brand-50/30' : 'border-subtle hover:border-control',
                jalur.tersembunyiOleh !== null && 'opacity-75',
            )}
        >
            <div className="flex items-start gap-3.5">
                <img
                    src={foto}
                    alt=""
                    aria-hidden="true"
                    className="h-22 w-24 shrink-0 rounded-kartu object-cover"
                />

                <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 pt-1">
                            <LabelKecocokan nilai={fit?.label ?? null} label={fit?.labelText ?? kataBelumDinilai} />
                        </div>
                        <TombolSimpan jalur={jalur} tampilkanToast={tampilkanToast} />
                    </div>

                    <h2 className="mt-1 text-subjudul font-extrabold text-primary">
                        <Tautan href={jalur.url} className="rounded-xs after:absolute after:inset-0 after:rounded-utama group-hover:text-brand-ink group-hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2">
                            {jalur.name}
                        </Tautan>
                    </h2>

                    <p className="mt-0.5 text-label text-secondary">
                        {jalur.gunungUrl ? (
                            <Tautan
                                href={jalur.gunungUrl}
                                className="relative z-10 underline decoration-subtle underline-offset-2 hover:decoration-current focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600"
                            >
                                {jalur.mountain}
                            </Tautan>
                        ) : (
                            jalur.mountain
                        )}
                        {jalur.province ? `, ${jalur.province}` : null}
                    </p>
                </div>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-subtle pt-3 min-[360px]:grid-cols-3">
                {[
                    ['Jarak', jalur.jarak],
                    ['Tanjakan', jalur.tanjakan === '-' ? '-' : `↑${jalur.tanjakan}`],
                    ['Naik', jalur.durasi],
                ].map(([judul, nilai]) => (
                    <div key={judul}>
                        <dt className="text-label text-muted">{judul}</dt>
                        <dd data-angka="" className="text-kecil font-extrabold text-primary">
                            {nilai}
                        </dd>
                    </div>
                ))}
            </dl>

            {jalur.garis ? <GarisProfil titik={jalur.garis} label={fit?.label ?? null} className="mt-2.5" /> : null}

            {fit ? (
                <p className={kelas('mt-2.5 text-meta', layak ? 'text-secondary' : 'text-warn-900')} data-fit-reason="">
                    {fit.alasan}
                </p>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <BarisStatus status={jalur.status} />
                {fit && layak ? (
                    <button
                        type="button"
                        aria-expanded={terbuka}
                        aria-controls={terbuka ? idAlasan : undefined}
                        onClick={() => setTerbuka((v) => !v)}
                        className={kelas(
                            'relative z-10 inline-flex min-h-11 items-center gap-1 rounded-full border border-control px-3.5 text-meta font-bold text-primary hover:bg-surface-sunken',
                            fokusTerlihat,
                        )}
                    >
                        Kenapa?<span className="sr-only"> {jalur.name}</span>
                        <Icon name="caret-down" size={16} className={kelas('transition-transform duration-cepat ease-gerak', terbuka && 'rotate-180')} />
                    </button>
                ) : null}
            </div>

            {jalur.tersembunyiOleh !== null ? (
                <p className="mt-2 text-meta text-muted">Tidak lolos saringan {jalur.tersembunyiOleh}; tampil karena Anda memilih Tampilkan juga.</p>
            ) : null}

            {fit && terbuka ? (
                <div id={idAlasan} className="relative z-10 mt-3 space-y-3 border-t border-subtle pt-3">
                    {fit.mengapaSesuai.length > 0 ? (
                        <div>
                            <h3 className="text-meta font-bold text-fit-cocok-teks">Mengapa sesuai</h3>
                            <ul className="mt-1 space-y-1">
                                {fit.mengapaSesuai.map((baris) => (
                                    <li key={baris} className="flex gap-2 text-kecil text-primary">
                                        <Icon name="check" size={16} className="mt-0.5 text-fit-cocok-teks" />
                                        <span className="min-w-0">{baris}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ) : null}
                    {fit.perluDiperhatikan.length > 0 ? (
                        <div>
                            <h3 className="text-meta font-bold text-fit-perlu-teks">Yang perlu diperhatikan</h3>
                            <ul className="mt-1 space-y-1">
                                {fit.perluDiperhatikan.map((baris) => (
                                    <li key={baris} className="flex gap-2 text-kecil text-primary">
                                        <Icon name="warning" size={16} className="mt-0.5 text-fit-perlu-teks" />
                                        <span className="min-w-0">{baris}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ) : null}
                    <Tautan
                        href={ruteKecocokan.url({ trail: jalur.slug })}
                        className="inline-flex min-h-11 items-center text-kecil font-bold text-brand-ink underline underline-offset-2 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600"
                    >
                        Lihat penilaian lengkap
                    </Tautan>
                </div>
            ) : null}
        </article>
    );
}

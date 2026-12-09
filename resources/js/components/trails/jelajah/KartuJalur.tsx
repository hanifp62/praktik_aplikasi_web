import { LabelKecocokan } from '@/components/trails/LabelKecocokan';
import type { KartuJalur as DataKartu } from '@/components/trails/types';
import { fokusTerlihat } from '@/components/ui/gaya';
import { Tautan } from '@/components/ui/Tautan';
import { kelas } from '@/lib/kelas';
import { fotoGunung } from '@/lib/mediaGunung';

interface KartuJalurProps {
    jalur: DataKartu;
    kataBelumDinilai: string;
    disorot?: boolean;
    onPilih?: (id: number) => void;
}

/**
 * Kartu jalur horizontal ringkas sesuai prototipe Figma (W2-02 & W3-02):
 * foto gunung di kiri, judul + Provinsi · Status · mdpl + jarak · tanjakan · durasi di tengah,
 * dan pil Route Fit di kanan atas.
 */
export function KartuJalur({ jalur, kataBelumDinilai, disorot = false, onPilih }: KartuJalurProps) {
    const fit = jalur.fit;
    const foto = fotoGunung(`${jalur.slug} ${jalur.mountain}`);
    const metrik = [
        jalur.jarak !== '-' ? jalur.jarak : null,
        jalur.tanjakan !== '-' ? `↑${jalur.tanjakan}` : null,
        jalur.durasi !== '-' ? jalur.durasi : null,
    ].filter(Boolean);

    const subbaris = [jalur.province, jalur.status?.label, jalur.mdpl].filter(Boolean).join(' · ');

    return (
        <article
            id={`jalur-${jalur.id}`}
            onClick={() => onPilih?.(jalur.id)}
            className={kelas(
                'group relative cursor-pointer rounded-utama border bg-surface p-3 transition-colors duration-sentuh',
                disorot ? 'border-brand-700 bg-brand-50/40' : 'border-subtle hover:border-control',
                jalur.tersembunyiOleh !== null && 'opacity-75',
            )}
        >
            <div className="flex items-center gap-3.5">
                <img
                    src={foto}
                    alt=""
                    aria-hidden="true"
                    className="h-20 w-24 shrink-0 rounded-kartu object-cover"
                />

                <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                        <h2 className="min-w-0 text-kecil font-extrabold text-primary" onClick={(e) => e.stopPropagation()}>
                            <Tautan
                                href={jalur.url}
                                className={kelas('inline-flex min-h-8 items-center rounded-xs hover:text-brand-ink hover:underline', fokusTerlihat)}
                            >
                                <span className="break-words">{jalur.name}</span>
                            </Tautan>
                        </h2>
                        <div className="shrink-0">
                            <LabelKecocokan nilai={fit?.label ?? null} label={fit?.labelText ?? kataBelumDinilai} />
                        </div>
                    </div>

                    {subbaris ? <p className="mt-0.5 break-words text-label text-muted">{subbaris}</p> : null}

                    {metrik.length > 0 ? (
                        <p data-angka="" className="mt-1.5 text-meta font-bold text-primary">
                            {metrik.join(' · ')}
                        </p>
                    ) : null}
                </div>
            </div>
        </article>
    );
}

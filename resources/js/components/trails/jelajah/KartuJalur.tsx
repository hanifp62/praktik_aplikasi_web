import { LabelKecocokan } from '@/components/trails/LabelKecocokan';
import type { KartuJalur as DataKartu } from '@/components/trails/types';
import { Button } from '@/components/ui/Button';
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
 * Kartu jalur horizontal interaktif (Jelajah & peta):
 * menampilkan foto gunung, judul, lokasi, status akses, Route Fit, gaya pendakian,
 * metrik jarak/tanjakan/durasi, serta dua tombol aksi aktif (Detail jalur & Rencanakan).
 * Klik area kartu menyorot rute di peta dan memperbarui panel detail jalur.
 */
export function KartuJalur({ jalur, kataBelumDinilai, disorot = false, onPilih }: KartuJalurProps) {
    const fit = jalur.fit;
    const foto = fotoGunung(`${jalur.slug} ${jalur.mountain}`);
    const metrik = [
        jalur.jarak !== '-' ? jalur.jarak : null,
        jalur.tanjakan !== '-' ? `↑${jalur.tanjakan}` : null,
        jalur.durasi !== '-' ? jalur.durasi : null,
    ].filter(Boolean);

    const subbaris = [jalur.mountain, jalur.province, jalur.status?.label, jalur.mdpl].filter(Boolean).join(' · ');

    return (
        <article
            id={`jalur-${jalur.id}`}
            onClick={() => onPilih?.(jalur.id)}
            className={kelas(
                'group relative cursor-pointer rounded-utama border bg-surface p-3.5 transition-colors duration-sentuh',
                disorot ? 'border-brand-700 bg-brand-50/40' : 'border-subtle hover:border-control',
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

                    {(jalur.gaya || jalur.tingkatTeknis) ? (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {jalur.gaya ? (
                                <span className="rounded-full bg-surface-sunken px-2.5 py-0.5 text-label font-semibold text-secondary">
                                    {jalur.gaya}
                                </span>
                            ) : null}
                            {jalur.tingkatTeknis ? (
                                <span className="rounded-full border border-subtle bg-surface px-2.5 py-0.5 text-label text-secondary">
                                    Teknis: {jalur.tingkatTeknis}
                                </span>
                            ) : null}
                        </div>
                    ) : null}
                </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-subtle pt-3" onClick={(e) => e.stopPropagation()}>
                <Button href={jalur.url} size="sm" variant="secondary" className="min-h-11 flex-1 rounded-full!">
                    Detail jalur
                </Button>
                <Button href={jalur.rencanaUrl ?? jalur.url} size="sm" variant="primary" className="min-h-11 flex-1 rounded-full!">
                    Rencanakan
                </Button>
            </div>
        </article>
    );
}

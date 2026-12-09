import { useState, type ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import { LembarBawah } from '@/components/ui/Lembar';
import { Lencana } from '@/components/ui/Lencana';
import { Tautan } from '@/components/ui/Tautan';
import { kelas } from '@/lib/kelas';
import { fotoGunung } from '@/lib/mediaGunung';
import { FormulirCatatan } from './FormulirCatatan';
import type { ButirRiwayat, FormulirCatatanData, KabarProgres, UbahCatatan } from './types';

const kartu = 'block w-full rounded-kartu border bg-surface p-3.5 text-left transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600';

/**
 * Riwayat satu tahun sesuai prototipe Figma (W2-04 & W3-03) dan spec v3 bagian 6.14:
 * kartu putih utuh "Catatan pendakian selesai" dengan thumbnail foto gunung per baris,
 * metrik ringkas, pil Detail/Ubah, serta status jelas untuk pendakian batal.
 */
export function RiwayatProgres({
    tahun,
    riwayat,
    terpotong,
    formulir,
    kabar,
}: {
    tahun: number;
    riwayat: ButirRiwayat[];
    terpotong: string | null;
    formulir: FormulirCatatanData;
    kabar: KabarProgres | null;
}) {
    const [sasaran, setSasaran] = useState<{ ubah: UbahCatatan | null } | null>(null);

    return (
        <section aria-labelledby="judul-riwayat" className="rounded-utama border border-subtle bg-surface p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-3">
                <h2 id="judul-riwayat" className="text-subjudul font-extrabold text-primary">
                    Catatan pendakian selesai
                </h2>
                <span className="text-meta tabular-nums text-muted">{tahun}</span>
            </div>
            <p role="status" className={kabar?.bagian === 'riwayat' ? 'mt-3 rounded-kartu border border-brand-300 bg-brand-100 p-3 text-kecil text-brand-900' : undefined}>
                {kabar?.bagian === 'riwayat' ? kabar.teks : ''}
            </p>

            {riwayat.length === 0 ? (
                <p className="mt-3 text-isi text-secondary">Belum ada pendakian tercatat di {tahun}.</p>
            ) : (
                <ul className="mt-4 space-y-2.5">
                    {riwayat.map((b) => (
                        <li key={b.kunci}>
                            {b.url !== null ? (
                                <Tautan href={b.url} className={kelas(kartu, b.keadaan === 'batal' ? 'border-dashed border-control' : 'border-subtle', 'hover:border-control hover:bg-surface-sunken/50')}>
                                    <IsiButir butir={b} aksiLabel="Detail" />
                                </Tautan>
                            ) : b.ubah !== null ? (
                                <button
                                    type="button"
                                    onClick={() => setSasaran({ ubah: b.ubah })}
                                    className={kelas(kartu, 'border-subtle hover:border-control hover:bg-surface-sunken/50')}
                                >
                                    <IsiButir butir={b} aksiLabel="Ubah" />
                                    <span className="sr-only">, ubah catatan</span>
                                </button>
                            ) : (
                                <div className={kelas(kartu, 'border-subtle')}>
                                    <IsiButir butir={b} />
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            {terpotong ? <p className="mt-2 text-meta text-muted">{terpotong}</p> : null}

            <button
                type="button"
                onClick={() => setSasaran({ ubah: null })}
                className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full border-2 border-dashed border-brand-700 px-4 text-kecil font-bold text-brand-ink hover:bg-brand-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2"
            >
                <Icon name="plus" size={20} />
                Catat pendakian di luar trip
            </button>

            <LembarBawah
                terbuka={sasaran !== null}
                onTutup={() => setSasaran(null)}
                judul={sasaran?.ubah ? 'Ubah catatan pendakian' : 'Catat pendakian di luar trip'}
                keterangan="Pendakian yang tidak direncanakan lewat trip di Memount."
            >
                {sasaran !== null ? <FormulirCatatan key={sasaran.ubah?.simpan ?? 'baru'} formulir={formulir} ubah={sasaran.ubah} onSelesai={() => setSasaran(null)} /> : null}
            </LembarBawah>
        </section>
    );
}

function IsiButir({ butir, aksiLabel }: { butir: ButirRiwayat; aksiLabel?: string }): ReactNode {
    return (
        <span className="flex items-center gap-3.5">
            <img
                src={fotoGunung(butir.nama)}
                alt=""
                aria-hidden="true"
                className="h-14 w-16 shrink-0 rounded-control object-cover"
            />
            <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center justify-between gap-2">
                    <span className="min-w-0 break-words text-kecil font-extrabold text-primary">{butir.nama}</span>
                    {aksiLabel ? (
                        <span className="shrink-0 rounded-full bg-surface-sunken px-3 py-1 text-label font-bold text-primary">
                            {aksiLabel}
                        </span>
                    ) : (
                        <Lencana nada={butir.keadaan === 'selesai' ? 'merek' : 'netral'}>{butir.lencana}</Lencana>
                    )}
                </span>
                <span className="mt-0.5 block text-label tabular-nums text-muted">
                    {[butir.tanggal, butir.baris].filter(Boolean).join(' · ')}
                </span>
                {butir.catatan ? (
                    <span className={kelas('mt-1 block text-label', butir.catatan.nada === 'komunitas' ? 'text-community-900' : 'text-muted')}>
                        {butir.catatan.teks}
                    </span>
                ) : null}
                {butir.kalimatBatal ? <span className="mt-1 block text-label text-primary">{butir.kalimatBatal}</span> : null}
            </span>
        </span>
    );
}

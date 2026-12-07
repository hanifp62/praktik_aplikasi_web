import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { ModalPasangMobile } from '@/components/ui/ModalPasangMobile';
import { Tautan } from '@/components/ui/Tautan';
import { fotoGunung } from '@/lib/mediaGunung';
import type { KartuPerjalananData } from './types';

/**
 * Kartu perjalanan berikutnya (fase B2, Figma W2-01 & W3-01):
 * foto gunung berpil H-15 · Camping, tanggal & peserta, ringkasan butir persiapan kritis
 * (tautan langsung ke daftar persiapan), tombol Lihat detail jalur, dan tombol primer
 * Mulai GPS di ponsel (membuka alur Pasang/Buka Memount Mobile).
 */
export function KartuPerjalanan({ kartu }: { kartu: KartuPerjalananData }) {
    const [modalMobile, setModalMobile] = useState(false);
    const { persiapan } = kartu;
    const foto = fotoGunung(`${kartu.jalurSlug ?? kartu.jalur} ${kartu.gunung}`);
    const tautanDetailJalur = kartu.jalurUrl ?? kartu.url;
    const tautanPersiapan = kartu.persiapanUrl ?? kartu.url;

    return (
        <>
            <article aria-labelledby={`perjalanan-${kartu.id}`} className="overflow-hidden rounded-utama border border-subtle bg-surface p-4">
                <div className="relative overflow-hidden rounded-kartu bg-surface-sunken">
                    <img
                        src={foto}
                        alt={`${kartu.jalur}, ${kartu.gunung}`}
                        className="h-36 w-full object-cover"
                    />
                    <div className="absolute left-3 top-3">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/95 px-3 py-1 text-label font-extrabold text-primary shadow-overlay">
                            {kartu.hari ? <span data-angka="">{kartu.hari}</span> : null}
                            {kartu.hari && kartu.jenisTrip ? <span aria-hidden="true">·</span> : null}
                            <span>{kartu.jenisTrip}</span>
                        </span>
                    </div>
                </div>

                <div className="mt-4">
                    <h2 id={`perjalanan-${kartu.id}`} className="wrap-break-word text-judul-kartu font-extrabold text-primary">
                        <Tautan
                            href={kartu.url}
                            className="rounded-xs underline-offset-2 hover:text-brand-ink hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600"
                        >
                            {kartu.nama}
                        </Tautan>
                    </h2>

                    <p data-angka="" className="mt-1 flex flex-wrap gap-x-1.5 text-meta text-secondary">
                        <span>{kartu.tanggal}</span>
                        {kartu.peserta ? (
                            <>
                                <span aria-hidden="true">·</span>
                                <span>{kartu.peserta}</span>
                            </>
                        ) : null}
                    </p>

                    {kartu.peringatan ? (
                        <p className="mt-2.5 text-meta font-bold text-warn-900">{kartu.peringatan}</p>
                    ) : null}

                    {persiapan.berlaku > 0 ? (
                        <Tautan
                            href={tautanPersiapan}
                            className="mt-3 flex min-h-11 items-center gap-2 rounded-control bg-warn-100 px-3 py-2 text-meta font-bold text-warn-900 hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-600"
                        >
                            <Icon name="warning" size={16} className="shrink-0" />
                            <span data-angka="">
                                Persiapan {persiapan.dikonfirmasi} dari {persiapan.berlaku} butir kritis
                            </span>
                        </Tautan>
                    ) : null}

                    <div className="mt-4 space-y-2.5">
                        <Button
                            variant="secondary"
                            size="sm"
                            href={tautanDetailJalur}
                            className="w-full rounded-full! border-subtle! bg-surface-sunken!"
                        >
                            Lihat detail jalur
                        </Button>
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={() => setModalMobile(true)}
                            className="w-full rounded-full!"
                        >
                            <Icon name="device-mobile" size={16} />
                            Mulai GPS di ponsel
                        </Button>
                    </div>
                </div>
            </article>

            <ModalPasangMobile
                terbuka={modalMobile}
                onTutup={() => setModalMobile(false)}
                tujuanMobile={`/mobile/mendaki?trip=${kartu.id}`}
            />
        </>
    );
}

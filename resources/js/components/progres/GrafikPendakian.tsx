import { useState } from 'react';
import { KontrolSegmen } from '@/components/ui/KontrolSegmen';
import { kelas } from '@/lib/kelas';
import type { BatangPendakian, GrafikPendakianData } from './types';

type Ukuran = 'tanjakan' | 'jarak';

const pilihanUkuran = [
    { nilai: 'tanjakan', label: 'Tanjakan' },
    { nilai: 'jarak', label: 'Jarak' },
] as const;

/**
 * Grafik per pendakian sesuai prototipe Figma (W2-04 & W3-03) dengan tetap menjaga
 * kontrak ProgressHierarchyTest: batang vertikal hijau bertingkat (lebih pekat untuk
 * capaian terbaru/tertinggi), garis kisi putus-putus horizontal, label bulan & gunung
 * di bawah setiap kolom, serta tabel sr-only lengkap untuk pembaca layar.
 */
export function GrafikPendakian({ grafik }: { grafik: GrafikPendakianData }) {
    const [ukuran, setUkuran] = useState<Ukuran>('tanjakan');
    const puncak = Math.max(1, ...grafik.batang.map((b) => b[ukuran].nilai ?? 0));
    const vertikal = grafik.batang.length <= 6;

    return (
        <section aria-labelledby="judul-grafik-pendakian" className="rounded-utama border border-subtle bg-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="judul-grafik-pendakian" className="text-subjudul font-extrabold text-primary">
                    {ukuran === 'tanjakan' ? 'Tanjakan per pendakian' : 'Jarak per pendakian'}
                </h2>
                <KontrolSegmen nama="ukuran-grafik" label="Ukuran pada grafik" pilihan={pilihanUkuran} nilai={ukuran} onUbah={setUkuran} className="w-52 max-w-full" />
            </div>

            <figure className="relative mt-5">
                {vertikal ? (
                    <div className="relative pt-2">
                        {/* Garis bantu horizontal tipis sesuai Figma W2-04 */}
                        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-10 top-6 flex flex-col justify-between">
                            <span className="border-t border-dashed border-subtle" />
                            <span className="border-t border-dashed border-subtle" />
                            <span className="border-t border-subtle" />
                        </div>

                        <ol aria-hidden="true" className="relative z-10 flex h-56 items-end justify-around gap-3 px-2 pt-6">
                            {grafik.batang.map((b, idx) => (
                                <KolomVertikal
                                    key={b.kunci}
                                    batang={b}
                                    indeks={idx}
                                    jumlah={grafik.batang.length}
                                    ukuran={ukuran}
                                    puncak={puncak}
                                />
                            ))}
                        </ol>
                    </div>
                ) : (
                    <ol aria-hidden="true" className="space-y-3">
                        {grafik.batang.map((b) => (
                            <Baris key={b.kunci} batang={b} ukuran={ukuran} puncak={puncak} />
                        ))}
                    </ol>
                )}

                <div className="sr-only">
                    <table>
                        <caption>Tanjakan dan jarak setiap pendakian, dari yang paling awal</caption>
                        <thead>
                            <tr>
                                <th scope="col">Pendakian</th>
                                <th scope="col">Bulan</th>
                                <th scope="col">Tanjakan</th>
                                <th scope="col">Jarak</th>
                            </tr>
                        </thead>
                        <tbody>
                            {grafik.batang.map((b) => (
                                <tr key={b.kunci}>
                                    <th scope="row">
                                        {b.nama}
                                        {b.terbaru ? ' (terbaru)' : ''}
                                    </th>
                                    <td>{b.bulan}</td>
                                    <td>{b.tanjakan.teks}</td>
                                    <td>{b.jarak.teks}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <figcaption className="mt-5 max-w-prose text-meta text-secondary">{grafik.keterangan[ukuran]}</figcaption>
                {grafik.catatan ? <p className="mt-1.5 text-label text-muted">{grafik.catatan}</p> : null}
            </figure>
        </section>
    );
}

function KolomVertikal({
    batang,
    indeks,
    jumlah,
    ukuran,
    puncak,
}: {
    batang: BatangPendakian;
    indeks: number;
    jumlah: number;
    ukuran: Ukuran;
    puncak: number;
}) {
    const angka = batang[ukuran];
    const tinggiPct = angka.nilai === null ? 0 : Math.max(14, Math.round((angka.nilai / puncak) * 100));
    const warnaBatang =
        batang.terbaru || indeks === jumlah - 1
            ? 'bg-brand-700'
            : indeks === 0 && jumlah >= 3
              ? 'bg-brand-300'
              : 'bg-brand-500';
    const namaSingkat = batang.nama.split(' via ')[0] ?? batang.nama;

    return (
        <li className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
            <span className={kelas('mb-1.5 text-center text-label tabular-nums', angka.nilai === null ? 'text-muted' : 'font-extrabold text-primary')}>
                {angka.teks}
            </span>
            <div className="flex w-full flex-1 items-end justify-center">
                {angka.nilai !== null ? (
                    <span
                        className={kelas('w-full max-w-14 rounded-t-control transition-all duration-sedang ease-gerak', warnaBatang)}
                        style={{ height: `${tinggiPct}%` }}
                    />
                ) : (
                    <span className="h-8 w-full max-w-14 rounded-t-control border-2 border-dashed border-control" />
                )}
            </div>
            <span className="mt-2.5 text-center text-label text-muted">
                {batang.bulan} · {namaSingkat}
            </span>
        </li>
    );
}

function Baris({ batang, ukuran, puncak }: { batang: BatangPendakian; ukuran: Ukuran; puncak: number }) {
    const angka = batang[ukuran];
    const lebar = angka.nilai === null ? 0 : Math.max(3, (angka.nilai / puncak) * 100);

    return (
        <li className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1">
            <span className="min-w-0 break-words text-kecil text-primary">
                <span className={batang.terbaru ? 'font-bold' : 'font-semibold'}>{batang.nama}</span> <span className="text-meta text-muted">{batang.bulan}</span>
            </span>
            <span className={kelas('text-kecil tabular-nums', angka.nilai === null ? 'text-muted' : 'text-primary', batang.terbaru && 'font-bold')}>{angka.teks}</span>
            <span
                className={kelas(
                    'col-span-2 block h-3 overflow-hidden rounded-full',
                    batang.keadaan === 'batal' && angka.nilai === null ? 'border border-dashed border-control' : 'bg-surface-sunken',
                )}
            >
                {angka.nilai !== null ? <span className={kelas('block h-full rounded-full', batang.terbaru ? 'bg-brand-700' : 'bg-brand-500')} style={{ width: `${lebar}%` }} /> : null}
            </span>
        </li>
    );
}

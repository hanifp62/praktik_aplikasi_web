import { router } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Skeleton';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { kelas } from '@/lib/kelas';
import { fotoGunung } from '@/lib/mediaGunung';
import { compare as trailsCompare } from '@/routes/trails';

export interface ItemKatalogBanding {
    id: number;
    name: string;
    slug: string;
    mountain: string;
    province: string;
    mdpl: string | null;
    jarak: string;
    tanjakan: string;
    gaya: string;
    tersimpan: boolean;
}

interface PemilihKatalogBandingProps {
    terpilihAwal: number[];
    maks: number;
    onTutup?: () => void;
}

/**
 * Pemilih katalog multi-jalur untuk halaman Bandingkan:
 * memuat seluruh jalur terbit secara on-demand, memungkinkan pencarian cepat, penyaringan
 * berdasarkan provinsi, dan pemilihan 2 sampai maks jalur secara langsung berdampingan.
 */
export function PemilihKatalogBanding({ terpilihAwal, maks, onTutup }: PemilihKatalogBandingProps) {
    const [katalog, setKatalog] = useState<ItemKatalogBanding[]>([]);
    const [provinsiList, setProvinsiList] = useState<string[]>([]);
    const [memuat, setMemuat] = useState(true);
    const [galat, setGalat] = useState<string | null>(null);
    const [cari, setCari] = useState('');
    const [provinsiAktif, setProvinsiAktif] = useState('');
    const [dipilih, setDipilih] = useState<number[]>(terpilihAwal);

    useEffect(() => {
        setDipilih(terpilihAwal);
    }, [terpilihAwal.join(',')]);

    useEffect(() => {
        let aktif = true;
        setMemuat(true);
        setGalat(null);

        fetch('/trails/compare/katalog', {
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
            credentials: 'same-origin',
        })
            .then((res) => {
                if (!res.ok) throw new Error('Gagal memuat katalog jalur.');
                return res.json() as Promise<{ data: ItemKatalogBanding[]; provinsi: string[] }>;
            })
            .then((json) => {
                if (!aktif) return;
                setKatalog(Array.isArray(json.data) ? json.data : []);
                setProvinsiList(Array.isArray(json.provinsi) ? json.provinsi : []);
            })
            .catch(() => {
                if (!aktif) return;
                setGalat('Daftar katalog jalur gagal dimuat. Coba muat ulang halaman.');
            })
            .finally(() => {
                if (aktif) setMemuat(false);
            });

        return () => {
            aktif = false;
        };
    }, []);

    const tersaring = useMemo(() => {
        const q = cari.trim().toLowerCase();
        return katalog.filter((item) => {
            if (provinsiAktif !== '' && item.province.toLowerCase() !== provinsiAktif.toLowerCase()) {
                return false;
            }
            if (q === '') return true;
            return (
                item.name.toLowerCase().includes(q)
                || item.mountain.toLowerCase().includes(q)
                || item.province.toLowerCase().includes(q)
            );
        });
    }, [katalog, cari, provinsiAktif]);

    const itemTerpilih = useMemo(
        () => dipilih.map((id) => katalog.find((k) => k.id === id)).filter((x): x is ItemKatalogBanding => x !== undefined),
        [dipilih, katalog],
    );

    const penuh = dipilih.length >= maks;

    const togglePilih = (id: number) => {
        setDipilih((sekarang) => {
            if (sekarang.includes(id)) {
                return sekarang.filter((x) => x !== id);
            }
            if (sekarang.length >= maks) {
                return sekarang;
            }
            return [...sekarang, id];
        });
    };

    const terapkanBanding = () => {
        if (dipilih.length < 2) return;
        router.get(trailsCompare.url({ query: { trails: dipilih.join(',') } }), {}, { preserveScroll: true });
        onTutup?.();
    };

    return (
        <section
            id="pemilih-katalog-banding"
            aria-labelledby="judul-pemilih-katalog"
            className="space-y-4 rounded-utama border border-control bg-surface p-5 sm:p-6"
        >
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 id="judul-pemilih-katalog" className="text-bagian font-extrabold text-primary">
                        Pilih 2 sampai {maks} jalur untuk dibandingkan
                    </h2>
                    <p className="mt-1 text-kecil text-secondary">
                        Centang beberapa jalur dari seluruh katalog gunung Indonesia, lalu tekan tombol Bandingkan.
                    </p>
                </div>
                {onTutup ? (
                    <Button variant="ghost" size="sm" onClick={onTutup} className="rounded-full!">
                        Tutup pemilih
                    </Button>
                ) : null}
            </div>

            {/* Ringkasan jalur terpilih + tombol terapkan */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-kartu border border-subtle bg-surface-sunken p-3.5">
                <div className="min-w-0 flex-1 space-y-2">
                    <p data-angka="" className="text-meta font-bold text-primary">
                        {dipilih.length} dari {maks} jalur dipilih
                        {dipilih.length < 2 ? ' (pilih minimal 2 jalur)' : ''}
                    </p>
                    {itemTerpilih.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                            {itemTerpilih.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => togglePilih(item.id)}
                                    className={kelas(
                                        'inline-flex min-h-11 items-center gap-1.5 rounded-full border border-brand-700 bg-brand-100 px-3 text-label font-bold text-brand-900 hover:bg-brand-200',
                                        fokusTerlihat,
                                        umpanTekan,
                                    )}
                                >
                                    <span>{item.name} ({item.mountain})</span>
                                    <Icon name="x" size={16} />
                                    <span className="sr-only">Hapus {item.name}</span>
                                </button>
                            ))}
                        </div>
                    ) : null}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {dipilih.length > 0 ? (
                        <Button variant="ghost" size="sm" onClick={() => setDipilih([])} className="rounded-full!">
                            Kosongkan
                        </Button>
                    ) : null}
                    <Button
                        variant="primary"
                        size="sm"
                        disabled={dipilih.length < 2}
                        onClick={terapkanBanding}
                        className="rounded-full! px-5!"
                    >
                        Bandingkan {dipilih.length >= 2 ? `${dipilih.length} jalur` : 'jalur'}
                    </Button>
                </div>
            </div>

            {/* Pencarian & saringan provinsi */}
            <div className="space-y-3">
                <div className="relative">
                    <label htmlFor="cari-katalog-banding" className="sr-only">
                        Cari gunung atau jalur untuk dibandingkan
                    </label>
                    <input
                        id="cari-katalog-banding"
                        type="search"
                        value={cari}
                        onChange={(e) => setCari(e.target.value)}
                        placeholder="Cari nama gunung, jalur, atau provinsi..."
                        className={kelas(
                            'min-h-11 w-full rounded-full border border-control bg-surface px-4 text-kecil text-primary placeholder:text-muted',
                            fokusTerlihat,
                        )}
                    />
                </div>

                {provinsiList.length > 1 ? (
                    <div role="group" aria-label="Saring provinsi di katalog perbandingan" className="flex flex-wrap gap-1.5">
                        <button
                            type="button"
                            aria-pressed={provinsiAktif === ''}
                            onClick={() => setProvinsiAktif('')}
                            className={kelas(
                                'min-h-11 rounded-full border px-3 text-label font-semibold transition-colors',
                                provinsiAktif === ''
                                    ? 'border-brand-700 bg-brand-700 text-on-brand'
                                    : 'border-control bg-surface text-secondary hover:bg-surface-sunken hover:text-primary',
                                fokusTerlihat,
                                umpanTekan,
                            )}
                        >
                            Semua daerah
                        </button>
                        {provinsiList.map((prov) => {
                            const aktif = provinsiAktif === prov;
                            return (
                                <button
                                    key={prov}
                                    type="button"
                                    aria-pressed={aktif}
                                    onClick={() => setProvinsiAktif(aktif ? '' : prov)}
                                    className={kelas(
                                        'min-h-11 rounded-full border px-3 text-label font-semibold transition-colors',
                                        aktif
                                            ? 'border-brand-700 bg-brand-700 text-on-brand'
                                            : 'border-control bg-surface text-secondary hover:bg-surface-sunken hover:text-primary',
                                        fokusTerlihat,
                                        umpanTekan,
                                    )}
                                >
                                    {prov}
                                </button>
                            );
                        })}
                    </div>
                ) : null}
            </div>

            {memuat ? (
                <div aria-busy="true" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                        <Skeleton key={i} rows={2} className="rounded-kartu border border-subtle bg-surface p-3.5" />
                    ))}
                </div>
            ) : galat ? (
                <p role="alert" className="rounded-kartu border border-warn-300 bg-warn-50 px-4 py-3 text-kecil font-semibold text-warn-900">
                    {galat}
                </p>
            ) : tersaring.length === 0 ? (
                <p className="rounded-kartu border border-subtle bg-surface-sunken px-4 py-3 text-kecil text-secondary">
                    Tidak ada jalur yang cocok dengan kata pencarian tersebut.
                </p>
            ) : (
                <ul className="grid max-h-[26rem] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                    {tersaring.map((item) => {
                        const aktif = dipilih.includes(item.id);
                        const nonaktif = penuh && !aktif;

                        return (
                            <li key={item.id}>
                                <button
                                    type="button"
                                    aria-pressed={aktif}
                                    disabled={nonaktif}
                                    onClick={() => togglePilih(item.id)}
                                    className={kelas(
                                        'flex min-h-11 w-full items-center gap-3 rounded-kartu border p-2.5 text-left transition-colors',
                                        aktif
                                            ? 'border-brand-700 bg-brand-50'
                                            : 'border-subtle bg-surface hover:border-control hover:bg-surface-sunken/70',
                                        nonaktif && 'cursor-not-allowed opacity-50',
                                        fokusTerlihat,
                                        umpanTekan,
                                    )}
                                >
                                    <img
                                        src={fotoGunung(`${item.slug} ${item.mountain}`)}
                                        alt=""
                                        aria-hidden="true"
                                        loading="lazy"
                                        decoding="async"
                                        className="size-12 shrink-0 rounded-control object-cover"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="wrap-break-word text-meta font-extrabold text-primary">{item.name}</p>
                                        <p className="wrap-break-word text-label text-secondary">
                                            {item.mountain} · {item.province}
                                        </p>
                                        <p data-angka="" className="mt-0.5 wrap-break-word text-label text-muted">
                                            {[item.jarak, item.tanjakan, item.gaya].filter((v) => v && v !== '-').join(' · ')}
                                        </p>
                                    </div>
                                    <span
                                        aria-hidden="true"
                                        className={kelas(
                                            'inline-flex size-7 shrink-0 items-center justify-center rounded-full border text-label font-bold',
                                            aktif
                                                ? 'border-brand-700 bg-brand-700 text-on-brand'
                                                : 'border-control bg-surface-sunken text-secondary',
                                        )}
                                    >
                                        {aktif ? <Icon name="check" size={16} /> : '+'}
                                    </span>
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
}

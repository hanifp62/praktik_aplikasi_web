import { useEffect, useRef, useState } from 'react';
import { kotakDari, usePetaDasar, type LapisanPeta, type Pustaka } from '@/components/peta/usePetaDasar';
import { WadahPeta } from '@/components/peta/WadahPeta';
import { warnaToken } from '@/components/peta/warnaToken';
import { LabelKecocokan } from '@/components/trails/LabelKecocokan';
import type { FiturPeta, KartuJalur } from '@/components/trails/types';
import { Button } from '@/components/ui/Button';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { kelas } from '@/lib/kelas';
import { fotoGunung } from '@/lib/mediaGunung';

type Pola = 'COCOK' | 'PERLU_PERSIAPAN' | 'KURANG_COCOK' | 'BELUM';

interface PetaJelajahProps {
    fitur: FiturPeta[];
    baris: KartuJalur[];
    sorot: number | null;
    onPilihJalur?: (id: number) => void;
    onLihatDiDaftar: (id: number) => void;
    kataBelumDinilai: string;
    lapisanAwal?: LapisanPeta;
    className?: string;
}

const LAPISAN_PILIH = ['jalur-awal', 'jalur-belum', 'jalur-kurang', 'jalur-perlu', 'jalur-cocok'];

function polaDari(b: KartuJalur | undefined): Pola {
    return b?.fit?.label ?? 'BELUM';
}

function warnaPola(pola: Pola): string {
    if (pola === 'COCOK') return warnaToken('--fit-cocok-teks', '#1e5e35');
    if (pola === 'PERLU_PERSIAPAN') return warnaToken('--fit-perlu-teks', '#7a4e0b');
    if (pola === 'KURANG_COCOK') return warnaToken('--fit-kurang-teks', '#8e2f22');

    return warnaToken('--fit-belum-teks', '#4e5551');
}

const batasDari = (maplibregl: Pustaka, fitur: FiturPeta[]) =>
    kotakDari(maplibregl, fitur.flatMap((f) => f.geometri.coordinates));

/**
 * Peta sebaran Jelajah & peta interaktif sesuai prototipe Figma (W2-02 & W3-02):
 * MapLibre GL 6 Satelit (Esri World Imagery) | Topografi (OpenTopoMap) dengan garis GeoJSON
 * jalur nyata, pin label gunung + Route Fit yang bisa diklik langsung, serta kartu pratinjau
 * melayang di dasar peta.
 */
export function PetaJelajah({
    fitur,
    baris,
    sorot,
    onPilihJalur,
    kataBelumDinilai,
    lapisanAwal = 'satelit',
    className,
}: PetaJelajahProps) {
    const wadah = useRef<HTMLDivElement>(null);
    const sudahDipaskan = useRef(false);
    const sorotLama = useRef<number | null>(null);
    const penandaRef = useRef<Array<{ id: number; marker: import('maplibre-gl').Marker; tombol: HTMLButtonElement }>>([]);
    const [terpilih, setTerpilih] = useState<number | null>(baris[0]?.id ?? null);
    const [lapisan, setLapisan] = useState<LapisanPeta>(lapisanAwal);

    const { peta: instansi, pustaka, siap, gagal } = usePetaDasar(wadah, {
        lapisan,
        saatSiap: (peta) => {
            sudahDipaskan.current = false;
            const kosong = { type: 'FeatureCollection' as const, features: [] };
            peta.addSource('jalur', { type: 'geojson', data: kosong, promoteId: 'id' });
            peta.addSource('awal', { type: 'geojson', data: kosong, promoteId: 'id' });
            const tepi = warnaToken('--surface', '#ffffff');
            const tebal = (biasa: number, disorot: number) =>
                ['case', ['boolean', ['feature-state', 'sorot'], false], disorot, biasa] as unknown as number;
            const pudar = ['case', ['boolean', ['get', 'pudar'], false], 0.45, 1] as unknown as number;
            const hanya = (pola: Pola) => ['==', ['get', 'pola'], pola] as import('maplibre-gl').FilterSpecification;

            peta.addLayer({ id: 'jalur-tepi', type: 'line', source: 'jalur', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': tepi, 'line-width': tebal(7, 10), 'line-opacity': pudar } });
            peta.addLayer({ id: 'jalur-cocok', type: 'line', source: 'jalur', filter: hanya('COCOK'), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': warnaPola('COCOK'), 'line-width': tebal(4, 6), 'line-opacity': pudar } });
            peta.addLayer({ id: 'jalur-perlu', type: 'line', source: 'jalur', filter: hanya('PERLU_PERSIAPAN'), layout: { 'line-cap': 'butt', 'line-join': 'round' }, paint: { 'line-color': warnaPola('PERLU_PERSIAPAN'), 'line-width': tebal(4, 6), 'line-dasharray': [4, 2], 'line-opacity': pudar } });
            peta.addLayer({ id: 'jalur-kurang', type: 'line', source: 'jalur', filter: hanya('KURANG_COCOK'), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': warnaPola('KURANG_COCOK'), 'line-width': tebal(4, 6), 'line-dasharray': [0.1, 2], 'line-opacity': pudar } });
            peta.addLayer({ id: 'jalur-belum', type: 'line', source: 'jalur', filter: hanya('BELUM'), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': warnaPola('BELUM'), 'line-width': tebal(4, 6), 'line-dasharray': [2.5, 2.5, 0.1, 2.5], 'line-opacity': pudar } });
            peta.addLayer({ id: 'jalur-awal', type: 'circle', source: 'awal', paint: { 'circle-radius': 6, 'circle-color': ['get', 'warna'], 'circle-stroke-color': tepi, 'circle-stroke-width': 2, 'circle-opacity': pudar, 'circle-stroke-opacity': pudar } });

            peta.on('click', (e) => {
                const teratas = peta.queryRenderedFeatures(e.point, { layers: LAPISAN_PILIH })[0];
                if (!teratas) return;
                const idKlik = Number(teratas.properties?.id);
                setTerpilih(idKlik);
                onPilihJalur?.(idKlik);
            });

            for (const namaLapisan of LAPISAN_PILIH) {
                peta.on('mouseenter', namaLapisan, () => {
                    peta.getCanvas().style.cursor = 'pointer';
                });
                peta.on('mouseleave', namaLapisan, () => {
                    peta.getCanvas().style.cursor = '';
                });
            }
        },
    });

    const aktifId = sorot ?? terpilih ?? baris[0]?.id ?? null;

    useEffect(() => {
        const peta = instansi.current;
        const maplibregl = pustaka.current;
        if (!siap || !peta || !maplibregl) return;

        const kartu = new Map(baris.map((b) => [b.id, b]));
        const properti = (id: number) => {
            const pola = polaDari(kartu.get(id));
            return { id, pola, warna: warnaPola(pola), pudar: (kartu.get(id)?.tersembunyiOleh ?? null) !== null };
        };

        (peta.getSource('jalur') as import('maplibre-gl').GeoJSONSource | undefined)?.setData({
            type: 'FeatureCollection',
            features: fitur.map((f) => ({ type: 'Feature' as const, id: f.id, properties: properti(f.id), geometry: f.geometri })),
        });
        (peta.getSource('awal') as import('maplibre-gl').GeoJSONSource | undefined)?.setData({
            type: 'FeatureCollection',
            features: fitur.map((f) => ({ type: 'Feature' as const, id: f.id, properties: properti(f.id), geometry: { type: 'Point' as const, coordinates: f.awal } })),
        });

        // Bersihkan marker lama lalu pasang pin pil Figma di koordinat asli setiap jalur.
        for (const item of penandaRef.current) {
            item.marker.remove();
        }
        penandaRef.current = [];

        const gunungTerlihat = new Set<string>();
        for (const f of fitur) {
            const data = kartu.get(f.id);
            if (!data) continue;
            const pendek = (data.mountain ?? data.name).replace(/^Gunung\s+/i, '');
            const kunciGunung = pendek.toLowerCase();
            if (gunungTerlihat.has(kunciGunung)) continue;
            gunungTerlihat.add(kunciGunung);
            const labelFit = data.fit?.labelText ?? kataBelumDinilai;
            const pola = polaDari(data);

            const tombol = document.createElement('button');
            tombol.type = 'button';
            tombol.dataset.pinId = String(f.id);
            tombol.className = 'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 py-2 text-label font-bold shadow-overlay transition-transform cursor-pointer hover:scale-105';
            tombol.style.backgroundColor = 'rgb(var(--surface))';
            tombol.style.color = 'rgb(var(--text-primary))';
            tombol.style.borderColor = 'rgb(var(--border-subtle))';
            tombol.setAttribute('aria-label', `${data.name}: ${labelFit}`);

            const titik = document.createElement('span');
            titik.className = 'inline-block size-2 shrink-0 rounded-full';
            titik.style.backgroundColor = pola === 'KURANG_COCOK' ? '#D6453D' : pola === 'PERLU_PERSIAPAN' ? '#D98A1A' : '#2E8B57';

            const teks = document.createElement('span');
            teks.textContent = `${pendek} · ${labelFit}`;

            tombol.appendChild(titik);
            tombol.appendChild(teks);
            tombol.addEventListener('click', (e) => {
                e.stopPropagation();
                setTerpilih(f.id);
                onPilihJalur?.(f.id);
                peta.fitBounds(batasDari(maplibregl, [f]), { padding: 72, maxZoom: 13 });
            });

            const marker = new maplibregl.Marker({ element: tombol, anchor: 'bottom' }).setLngLat(f.awal).addTo(peta);
            penandaRef.current.push({ id: f.id, marker, tombol });
        }

        if (!sudahDipaskan.current && fitur.length > 0) {
            peta.fitBounds(batasDari(maplibregl, fitur), { padding: 56, maxZoom: 12, duration: 0 });
            sudahDipaskan.current = true;
        }

        return () => {
            for (const item of penandaRef.current) {
                item.marker.remove();
            }
            penandaRef.current = [];
        };
    }, [fitur, baris, siap, instansi, pustaka, kataBelumDinilai, onPilihJalur]);

    // Sinkronkan gaya aktif pin pil & garis yang disorot.
    useEffect(() => {
        const peta = instansi.current;
        if (siap && peta) {
            if (sorotLama.current !== null) {
                peta.setFeatureState({ source: 'jalur', id: sorotLama.current }, { sorot: false });
            }
            if (aktifId !== null && fitur.some((f) => f.id === aktifId)) {
                peta.setFeatureState({ source: 'jalur', id: aktifId }, { sorot: true });
            }
            sorotLama.current = aktifId;
        }

        for (const item of penandaRef.current) {
            const aktif = item.id === aktifId;
            item.tombol.style.backgroundColor = aktif ? 'rgb(var(--brand-700))' : 'rgb(var(--surface))';
            item.tombol.style.color = aktif ? 'rgb(var(--on-brand))' : 'rgb(var(--text-primary))';
            item.tombol.style.borderColor = aktif ? 'rgb(var(--brand-700))' : 'rgb(var(--border-subtle))';
            item.tombol.style.zIndex = aktif ? '20' : '10';
        }
    }, [aktifId, siap, fitur, instansi]);

    const pratinjau = baris.find((b) => b.id === aktifId) ?? baris[0] ?? null;
    const metrikPratinjau = pratinjau
        ? [
              pratinjau.jarak !== '-' ? pratinjau.jarak : null,
              pratinjau.tanjakan !== '-' ? `↑${pratinjau.tanjakan}` : null,
              pratinjau.durasi !== '-' ? pratinjau.durasi : null,
          ].filter(Boolean)
        : [];

    return (
        <div className={kelas('flex flex-col', className)}>
            <WadahPeta
                wadahRef={wadah}
                label="Peta sebaran jalur"
                gagal={gagal}
                lapisan={lapisan}
                ukuran="min-h-0 flex-1"
                cadangan="Daftar jalur tetap dapat dipakai di kolom kiri."
            >
                {/* Pengalih Satelit | Topografi kanan atas sesuai Figma W2-02 */}
                {!gagal ? (
                    <div className="pointer-events-none absolute right-14 top-4 z-10">
                        <div
                            role="group"
                            aria-label="Lapisan peta"
                            className="pointer-events-auto inline-flex items-center rounded-full border border-subtle bg-surface/95 p-1 shadow-overlay"
                        >
                            {(['satelit', 'topografi'] as const).map((mode) => {
                                const aktif = lapisan === mode;
                                return (
                                    <button
                                        key={mode}
                                        type="button"
                                        aria-pressed={aktif}
                                        onClick={() => {
                                            sudahDipaskan.current = false;
                                            setLapisan(mode);
                                        }}
                                        className={kelas(
                                            'min-h-11 rounded-full px-4 text-meta font-semibold transition-colors',
                                            aktif ? 'bg-brand-700 text-on-brand' : 'text-secondary hover:text-primary',
                                            fokusTerlihat,
                                            umpanTekan,
                                        )}
                                    >
                                        {mode === 'satelit' ? 'Satelit' : 'Topografi'}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                ) : null}

                {/* Kartu pratinjau melayang bawah penuh sesuai Figma W2-02 & W3-02 */}
                {pratinjau ? (
                    <div className="absolute inset-x-4 bottom-4 z-20 flex flex-wrap items-center justify-between gap-4 rounded-utama border border-subtle bg-surface/95 p-3.5 shadow-overlay">
                        <div className="flex min-w-0 items-center gap-3.5">
                            <img
                                src={fotoGunung(`${pratinjau.slug} ${pratinjau.mountain}`)}
                                alt=""
                                aria-hidden="true"
                                className="h-14 w-16 shrink-0 rounded-control object-cover"
                            />
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-subjudul font-extrabold text-primary">{pratinjau.name}</p>
                                    <LabelKecocokan nilai={pratinjau.fit?.label ?? null} label={pratinjau.fit?.labelText ?? kataBelumDinilai} />
                                </div>
                                {metrikPratinjau.length > 0 ? (
                                    <p data-angka="" className="mt-0.5 text-meta text-secondary">
                                        {metrikPratinjau.join(' · ')}
                                    </p>
                                ) : null}
                            </div>
                        </div>
                        <Button href={pratinjau.url} size="sm" className="shrink-0 rounded-full! px-5!">
                            Lihat detail jalur
                        </Button>
                    </div>
                ) : null}
            </WadahPeta>
        </div>
    );
}

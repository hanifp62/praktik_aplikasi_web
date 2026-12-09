import type { LapisanPeta } from '@/components/peta/usePetaDasar';
import { Button } from '@/components/ui/Button';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { kelas } from '@/lib/kelas';
import { fotoGunung, koordinatPetaGunung, MEDIA_STATIS } from '@/lib/mediaGunung';

export interface PinPetaVisual {
    id: number;
    slug: string;
    nama: string;
    labelPin: string;
    gunung: string;
    ringkasan: string;
    url: string;
    foto?: string | null;
    gaya?: string;
    teknis?: string | null;
    panduanPemula?: string;
    labelAksi: string;
    urlSekunder?: string | null;
    labelSekunder?: string | null;
    warnaTitik?: 'buka' | 'dibatasi' | 'tutup' | 'belum' | 'cocok' | 'perlu' | 'kurang';
}

interface PetaVisualInteraktifProps {
    pin: PinPetaVisual[];
    terpilihId: number | null;
    onPilih: (id: number) => void;
    lapisan: LapisanPeta;
    onUbahLapisan: (lapisan: LapisanPeta) => void;
    labelAria: string;
    className?: string;
}

const warnaTitikMap: Record<NonNullable<PinPetaVisual['warnaTitik']>, string> = {
    buka: 'bg-status-buka',
    dibatasi: 'bg-status-dibatasi',
    tutup: 'bg-status-tutup',
    belum: 'bg-status-belum',
    cocok: 'bg-status-buka',
    perlu: 'bg-status-dibatasi',
    kurang: 'bg-status-tutup',
};

/**
 * Peta satelit & topografi visual interaktif sesuai prototipe Figma (W1-02, W2-02, W5-01..06):
 * menampilkan citra gunung satelit lokal atau kontur topografi halus dengan pin jalur yang
 * dapat diklik serta kartu pratinjau melayang di bagian bawah. Dipakai saat geometri PostGIS
 * belum tersedia (pratinjau SQLite) atau WebGL tidak aktif di peramban.
 */
export function PetaVisualInteraktif({
    pin,
    terpilihId,
    onPilih,
    lapisan,
    onUbahLapisan,
    labelAria,
    className,
}: PetaVisualInteraktifProps) {
    const aktif = pin.find((p) => p.id === terpilihId) ?? pin[0] ?? null;

    // Satu pin representatif per gunung agar label tidak bertumpuk di atas citra satelit;
    // bila pengguna memilih jalur lain di gunung yang sama, pin itu menggantikan pin gunung tsb.
    const pinTampil: PinPetaVisual[] = [];
    const gunungSudah = new Set<string>();
    if (aktif) {
        pinTampil.push(aktif);
        gunungSudah.add(aktif.gunung.toLowerCase());
    }
    for (const item of pin) {
        if (pinTampil.length >= 5) break;
        const kunci = item.gunung.toLowerCase();
        if (gunungSudah.has(kunci)) continue;
        gunungSudah.add(kunci);
        pinTampil.push(item);
    }

    return (
        <div
            role="region"
            aria-label={labelAria}
            className={kelas(
                'relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-utama border border-subtle bg-surface-sunken',
                className,
            )}
        >
            {/* Lapisan latar: Satelit foto lokal atau Topografi garis kontur halus */}
            {lapisan === 'satelit' ? (
                <img
                    src={MEDIA_STATIS.petaSatelit}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />
            ) : (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-canvas">
                    <svg viewBox="0 0 900 760" preserveAspectRatio="xMidYMid slice" className="h-full w-full text-brand-500/30">
                        <defs>
                            <pattern id="grid-topo-memount" width="72" height="72" patternUnits="userSpaceOnUse">
                                <path d="M 72 0 L 0 0 0 72" fill="none" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" />
                            </pattern>
                        </defs>
                        <rect width="900" height="760" fill="url(#grid-topo-memount)" />
                        <g fill="none" stroke="currentColor" strokeWidth="1.5">
                            <ellipse cx="470" cy="360" rx="340" ry="240" strokeOpacity="0.45" />
                            <ellipse cx="470" cy="360" rx="285" ry="198" strokeOpacity="0.52" />
                            <ellipse cx="470" cy="360" rx="230" ry="156" strokeOpacity="0.6" />
                            <ellipse cx="470" cy="360" rx="175" ry="118" strokeOpacity="0.68" />
                            <ellipse cx="470" cy="360" rx="122" ry="82" strokeOpacity="0.78" />
                            <ellipse cx="470" cy="360" rx="70" ry="46" strokeOpacity="0.9" />
                            <path d="M 140 620 Q 320 480 460 365 T 760 190" strokeDasharray="6 6" strokeOpacity="0.85" strokeWidth="2.2" />
                        </g>
                    </svg>
                </div>
            )}

            {/* Pengalih lapisan Satelit | Topografi di kanan atas sesuai prototipe Figma */}
            <div className="pointer-events-none absolute right-4 top-4 z-30">
                <div
                    role="group"
                    aria-label="Lapisan peta"
                    className="pointer-events-auto inline-flex items-center rounded-full border border-subtle bg-surface/95 p-1 shadow-overlay"
                >
                    {(['satelit', 'topografi'] as const).map((mode) => {
                        const terpilih = lapisan === mode;
                        return (
                            <button
                                key={mode}
                                type="button"
                                aria-pressed={terpilih}
                                onClick={() => onUbahLapisan(mode)}
                                className={kelas(
                                    'min-h-11 rounded-full px-4 text-meta font-semibold transition-colors',
                                    terpilih ? 'bg-brand-700 text-on-brand' : 'text-secondary hover:text-primary',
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

            {/* Pin gunung interaktif di atas kanvas peta */}
            <div className="relative z-10 flex-1">
                {pinTampil.map((item) => {
                    const pos = koordinatPetaGunung(item.slug || item.gunung);
                    const terpilih = aktif?.id === item.id;
                    const warnaTitik = terpilih
                        ? 'bg-aksen-pos'
                        : warnaTitikMap[item.warnaTitik ?? 'buka'];

                    return (
                        <button
                            key={item.id}
                            type="button"
                            aria-pressed={terpilih}
                            onClick={() => onPilih(item.id)}
                            style={{
                                left: `${Math.min(82, Math.max(16, pos.x))}%`,
                                top: `${Math.min(76, Math.max(22, pos.y))}%`,
                            }}
                            className={kelas(
                                'absolute -translate-x-1/2 -translate-y-1/2 inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-meta font-bold shadow-overlay transition-transform',
                                terpilih
                                    ? 'z-20 scale-105 border-brand-700 bg-brand-700 text-on-brand'
                                    : 'z-10 border-subtle bg-surface/95 text-primary hover:bg-surface',
                                fokusTerlihat,
                                umpanTekan,
                            )}
                        >
                            <span aria-hidden="true" className={kelas('size-2 shrink-0 rounded-full', warnaTitik)} />
                            <span>{item.labelPin}</span>
                        </button>
                    );
                })}
            </div>

            {/* Kartu pratinjau jalur melayang di dasar peta (Figma W1-02 / W2-02) */}
            {aktif ? (
                <div className="relative z-20 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-4 rounded-utama border border-subtle bg-surface/95 p-3.5 shadow-overlay">
                        <div className="flex min-w-0 items-center gap-3.5">
                            <img
                                src={fotoGunung(aktif.slug || aktif.gunung, aktif.foto)}
                                alt=""
                                aria-hidden="true"
                                className="h-14 w-16 shrink-0 rounded-control object-cover"
                            />
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-subjudul font-bold text-primary">{aktif.nama}</p>
                                    {aktif.gaya ? (
                                        <span className="rounded-full bg-surface-sunken px-2.5 py-0.5 text-label font-semibold text-secondary">
                                            {aktif.gaya}
                                        </span>
                                    ) : null}
                                    {aktif.teknis ? (
                                        <span className="rounded-full border border-subtle bg-surface px-2.5 py-0.5 text-label text-secondary">
                                            Teknis: {aktif.teknis}
                                        </span>
                                    ) : null}
                                </div>
                                <p data-angka="" className="mt-0.5 text-meta font-semibold text-secondary">
                                    {aktif.ringkasan}
                                </p>
                                {aktif.panduanPemula ? (
                                    <p className="mt-1 text-label leading-relaxed text-secondary">
                                        {aktif.panduanPemula}
                                    </p>
                                ) : null}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {aktif.urlSekunder && aktif.labelSekunder ? (
                                <Button size="sm" variant="secondary" href={aktif.urlSekunder} className="rounded-full!">
                                    {aktif.labelSekunder}
                                </Button>
                            ) : null}
                            <Button size="sm" href={aktif.url} className="rounded-full! px-5!">
                                {aktif.labelAksi}
                            </Button>
                        </div>
                    </div>
                </div>
            ) : null}
        </div>
    );
}

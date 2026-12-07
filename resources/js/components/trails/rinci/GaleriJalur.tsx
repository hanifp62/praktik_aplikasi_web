import { Icon } from '@/components/ui/Icon';
import { galeriGunung } from '@/lib/mediaGunung';

interface GaleriJalurProps {
    nama: string;
    gunung: string;
}

/**
 * Galeri bento 3 foto gunung lokal terkurasi untuk halaman rincian jalur (Figma W2-03).
 * Hanya membaca aset terkurasi di public/images/gunung/*.webp; foto laporan komunitas
 * tidak pernah dijadikan hero jalur (R-017).
 */
export function GaleriJalur({ nama, gunung }: GaleriJalurProps) {
    const [fotoUtama, fotoKawah, fotoPunggungan] = galeriGunung(`${nama} ${gunung}`);

    return (
        <section aria-label="Galeri jalur" className="grid gap-3 sm:grid-cols-12">
            <div className="relative overflow-hidden rounded-utama border border-subtle bg-surface-sunken sm:col-span-8">
                <img
                    src={fotoUtama}
                    alt={`${nama}, ${gunung}`}
                    className="h-64 w-full object-cover sm:h-88"
                />
                <a
                    href="#peta-jalur-bagian"
                    className="absolute bottom-3.5 left-3.5 inline-flex min-h-11 items-center gap-2 rounded-full bg-surface/95 px-4 py-2 text-meta font-bold text-primary shadow-overlay hover:bg-surface"
                >
                    <Icon name="map-trifold" size={16} />
                    <span>Lihat di peta</span>
                </a>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:col-span-4 sm:grid-cols-1">
                <div className="overflow-hidden rounded-utama border border-subtle bg-surface-sunken">
                    <img
                        src={fotoKawah}
                        alt={`Citra udara kawasan ${gunung}`}
                        className="h-32 w-full object-cover sm:h-[169px]"
                    />
                </div>
                <div className="overflow-hidden rounded-utama border border-subtle bg-surface-sunken">
                    <img
                        src={fotoPunggungan}
                        alt={`Panorama punggungan menuju ${gunung}`}
                        className="h-32 w-full object-cover sm:h-[169px]"
                    />
                </div>
            </div>
        </section>
    );
}

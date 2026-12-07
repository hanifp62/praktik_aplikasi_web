import { useState, type ReactNode } from 'react';
import { Mark } from '@/components/brand/Mark';
import { JudulHalaman } from '@/components/ui/JudulHalaman';
import { Tautan } from '@/components/ui/Tautan';
import { fokusTerlihat } from '@/components/ui/gaya';
import { PublicLayout } from '@/layouts/PublicLayout';
import { kelas } from '@/lib/kelas';
import { MEDIA_STATIS } from '@/lib/mediaGunung';

/**
 * Layout tamu sesuai prototipe Figma (W1-04):
 * bilah navigasi publik bersih di atas, formulir masuk/daftar lapang di kiri,
 * dan foto hutan gunung penuh dengan keterangan sinkronisasi aplikasi mobile di kanan.
 */
export function GuestLayout({ children }: { children: ReactNode }) {
    const [modalPasang, setModalPasang] = useState(false);

    return (
        <PublicLayout aktif={null} modalTerbuka={modalPasang} onUbahModal={setModalPasang} tanpaKaki tanpaMain>
            <JudulHalaman />
            <main id="konten" tabIndex={-1} className="flex-1 focus:outline-hidden">
                <div className="mx-auto grid min-h-[calc(100dvh-4.25rem)] max-w-[1360px] items-center gap-10 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:py-10">
                <div className="mx-auto w-full max-w-sm lg:col-span-5">
                    <span className="inline-flex size-10 items-center justify-center rounded-control bg-brand-700 text-on-brand">
                        <Mark className="size-6" />
                    </span>

                    <div className="mt-5">{children}</div>

                    <div className="mt-6 flex flex-wrap items-center gap-5 text-meta text-secondary">
                        <Tautan
                            href="/jelajah"
                            className={kelas('inline-flex min-h-11 items-center font-bold text-brand-ink hover:underline', fokusTerlihat)}
                        >
                            Jelajah tanpa masuk
                        </Tautan>
                        <button
                            type="button"
                            onClick={() => setModalPasang(true)}
                            className={kelas('inline-flex min-h-11 items-center font-medium text-secondary hover:text-primary hover:underline', fokusTerlihat)}
                        >
                            Pasang langsung di ponsel
                        </button>
                    </div>
                </div>

                <aside
                    aria-label="Sinkronisasi aplikasi mobile Memount"
                    className="relative hidden overflow-hidden rounded-utama border border-subtle bg-surface-forest lg:col-span-7 lg:block lg:h-[640px]"
                >
                    <img
                        src={MEDIA_STATIS.loginHutan}
                        alt="Jalur hutan pegunungan berkabut menuju punggungan Gunung Gede"
                        className="h-full w-full object-cover"
                    />
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-surface-forest/95 via-surface-forest/65 to-transparent"
                    />
                    <div className="absolute inset-x-7 bottom-7 z-10 max-w-lg text-forest">
                        <p className="text-judul-kartu font-extrabold leading-snug text-forest">
                            Sinkron otomatis dengan aplikasi mobile.
                        </p>
                        <p className="mt-1.5 text-kecil text-forest-muted">
                            Rekam jalur dengan GPS di ponsel, lalu tinjau elevasi, riwayat, dan progres Anda di layar lebar.
                        </p>
                    </div>
                </aside>
            </div>
            </main>
        </PublicLayout>
    );
}

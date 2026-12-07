import { useState, type ReactNode } from 'react';
import { Lockup } from '@/components/brand/Lockup';
import { Icon } from '@/components/ui/Icon';
import { JudulHalaman } from '@/components/ui/JudulHalaman';
import { ModalPasangMobile } from '@/components/ui/ModalPasangMobile';
import { Tautan } from '@/components/ui/Tautan';
import { VisualGunung } from '@/components/ui/VisualGunung';
import { fokusTerlihat } from '@/components/ui/gaya';
import { kelas } from '@/lib/kelas';

const sorotanSinkron = [
    'Penilaian Route Fit pribadi tanpa skor persen buatan',
    'Status resmi balai pengelola kawasan dan cuaca wilayah BMKG',
    'Rencana trip dan checklist sinkron otomatis ke aplikasi mobile',
] as const;

/**
 * Layout tamu Figma v4 (W1-04): kartu dua kolom di layar lebar (formulir akun di kiri,
 * panel visual editorial dan sinkronisasi mobile di kanan) dan satu kolom ringkas di ponsel.
 */
export function GuestLayout({ children }: { children: ReactNode }) {
    const [modalPasang, setModalPasang] = useState(false);

    return (
        <main id="konten" tabIndex={-1} className="flex min-h-dvh flex-col justify-center bg-canvas px-4 py-8 sm:px-6">
            <JudulHalaman />

            <div className="mx-auto grid w-full max-w-5xl overflow-hidden rounded-utama border border-subtle bg-surface lg:grid-cols-12">
                <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6">
                    <div>
                        <Lockup href="/" />
                        <div className="mt-6">{children}</div>
                    </div>

                    <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-subtle pt-4 text-meta text-secondary">
                        <Tautan href="/jelajah" className={kelas('inline-flex min-h-11 items-center font-semibold text-brand-ink hover:underline', fokusTerlihat)}>
                            Jelajah tanpa masuk
                        </Tautan>
                        <button
                            type="button"
                            onClick={() => setModalPasang(true)}
                            className={kelas('inline-flex min-h-11 items-center font-semibold text-secondary hover:text-primary hover:underline', fokusTerlihat)}
                        >
                            Pasang langsung di ponsel
                        </button>
                    </div>
                </div>

                <aside
                    aria-label="Ringkasan platform Memount"
                    className="hidden flex-col justify-between border-l border-subtle bg-surface-sunken p-8 lg:col-span-6 lg:flex"
                >
                    <div className="space-y-4">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3 py-1 text-label font-bold text-brand-900">
                            <Icon name="pos" size={16} />
                            Sinkron otomatis dengan aplikasi mobile
                        </span>
                        <VisualGunung
                            rasio="hero"
                            judul="Rencanakan di web, lacak di jalur"
                            subjudul="Route Fit · Persiapan · Mode Lapangan 7:1"
                            lencana="Web & Mobile PWA"
                        />
                    </div>

                    <div className="mt-6 space-y-3">
                        <p className="text-subjudul font-bold text-primary">Satu akun untuk seluruh perjalanan gunung Anda</p>
                        <ul className="space-y-2">
                            {sorotanSinkron.map((teks) => (
                                <li key={teks} className="flex items-start gap-2.5 text-kecil text-secondary">
                                    <Icon name="check" size={16} className="mt-0.5 text-brand-ink" />
                                    <span>{teks}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </aside>
            </div>

            <ModalPasangMobile terbuka={modalPasang} onTutup={() => setModalPasang(false)} />
        </main>
    );
}

import { router, usePage } from '@inertiajs/react';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { Sakelar } from '@/components/ui/Sakelar';
import { ThemePicker } from '@/components/ui/ThemePicker';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { kelas } from '@/lib/kelas';
import { simpan } from '@/routes/tampilan';
import { simpan as simpanTema } from '@/routes/tema';
import type { PropsBersama } from '@/types';

/**
 * Tema tampilan Web sesuai prototipe Figma (W4-01) dan spec v3 bagian 6.15:
 * dua kartu pratinjau kontras berdampingan (Mode Terang di kiri vs Mode Gelap AAA
 * bernuansa hutan gelap di kanan), ditambah ThemePicker lengkap dan sakelar aksesibilitas.
 */
export function TampilanProfil() {
    const { tema, tampilan } = usePage<PropsBersama>().props;

    const ubah = (data: { efek: 'otomatis' | 'solid' } | { gerak: 'sistem' | 'kurangi' }) => router.post(simpan.url(), data, { preserveScroll: true });

    const pilihTema = (target: 'light' | 'dark') => {
        router.post(
            simpanTema.url(),
            { tema: target },
            {
                preserveScroll: true,
                onSuccess: () => window.terapkanTema?.(),
            },
        );
    };

    return (
        <Card title="Tema tampilan Web" subtitle="Berlaku di peramban ini dan langsung diterapkan ke seluruh layar.">
            {/* Dua kartu pratinjau visual sesuai prototipe Figma W4-01 */}
            <div className="mb-6 grid gap-4 sm:grid-cols-2" role="group" aria-label="Pilih cepat tema tampilan">
                <button
                    type="button"
                    aria-pressed={tema === 'light'}
                    onClick={() => pilihTema('light')}
                    className={kelas(
                        'flex min-h-11 flex-col justify-between rounded-utama border-2 p-5 text-left transition-colors',
                        tema === 'light' ? 'border-brand-700 bg-surface' : 'border-subtle bg-surface hover:border-control',
                        fokusTerlihat,
                        umpanTekan,
                    )}
                >
                    <div>
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-subjudul font-extrabold text-primary">
                                Mode Terang{tema === 'light' ? ' · Aktif' : ''}
                            </span>
                            {tema === 'light' ? <Icon name="check" size={16} className="text-brand-ink" /> : null}
                        </div>
                        <p className="mt-1.5 text-meta text-secondary">
                            Latar bersih kontras tinggi untuk tinjauan di dalam ruangan.
                        </p>
                    </div>
                    <span className="mt-4 inline-flex min-h-9 w-fit items-center rounded-full bg-surface-sunken px-3.5 text-label font-bold text-primary">
                        {tema === 'light' ? 'Sedang aktif' : 'Gunakan Mode Terang'}
                    </span>
                </button>

                <button
                    type="button"
                    aria-pressed={tema === 'dark'}
                    onClick={() => pilihTema('dark')}
                    className={kelas(
                        'flex min-h-11 flex-col justify-between rounded-utama border-2 bg-surface-forest p-5 text-left text-forest transition-colors',
                        tema === 'dark' ? 'border-brand-500' : 'border-surface-forest hover:border-brand-300',
                        fokusTerlihat,
                        umpanTekan,
                    )}
                >
                    <div>
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-subjudul font-extrabold text-forest">
                                Mode Gelap AAA{tema === 'dark' ? ' · Aktif' : ''}
                            </span>
                            {tema === 'dark' ? <Icon name="check" size={16} className="text-forest" /> : null}
                        </div>
                        <p className="mt-1.5 text-meta text-forest-muted">
                            Kontras tinggi hemat mata, selaras dengan Mode Lapangan.
                        </p>
                    </div>
                    <span className="mt-4 inline-flex min-h-9 w-fit items-center rounded-full bg-brand-100 px-3.5 text-label font-extrabold text-brand-900">
                        {tema === 'dark' ? 'Sedang aktif' : 'Gunakan Mode Gelap'}
                    </span>
                </button>
            </div>

            <ThemePicker />

            <div className="mt-4 divide-y divide-subtle border-t border-subtle">
                <Sakelar
                    judul="Kurangi efek transparan"
                    keterangan="Permukaan yang melayang memakai warna penuh, lebih mudah dibaca di bawah matahari."
                    nyala={tampilan.efek === 'solid'}
                    onUbah={(nyala) => ubah({ efek: nyala ? 'solid' : 'otomatis' })}
                />
                <Sakelar
                    judul="Kurangi gerak"
                    keterangan="Animasi dipendekkan di aplikasi ini, apa pun setelan perangkat Anda."
                    nyala={tampilan.gerak === 'kurangi'}
                    onUbah={(nyala) => ubah({ gerak: nyala ? 'kurangi' : 'sistem' })}
                />
            </div>
            <p className="mt-3 text-kecil text-secondary">Jam trip ditampilkan menurut zona gunungnya, dengan penanda WIB, WITA, atau WIT.</p>
        </Card>
    );
}

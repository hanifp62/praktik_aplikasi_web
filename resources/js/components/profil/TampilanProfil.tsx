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
 * Tampilan di Profil Figma v4 (W4-01 & spec v3 bagian 6.15): kartu pratinjau visual
 * Mode Terang vs Mode Gelap AAA plus ThemePicker lengkap (Ikuti sistem, Terang, Gelap),
 * pengurang efek transparan, dan pengurang gerak.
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
        <Card title="Tema tampilan" subtitle="Berlaku di peramban ini dan langsung diterapkan ke seluruh layar.">
            {/* Pratinjau visual Mode Terang vs Mode Gelap AAA (Figma W4-01) */}
            <div className="mb-5 grid gap-3 sm:grid-cols-2" role="group" aria-label="Pilih cepat tema tampilan">
                <button
                    type="button"
                    aria-pressed={tema === 'light'}
                    onClick={() => pilihTema('light')}
                    className={kelas(
                        'rounded-kartu border p-4 text-left transition-colors',
                        tema === 'light' ? 'border-brand-700 bg-brand-50' : 'border-control bg-surface hover:bg-surface-sunken',
                        fokusTerlihat,
                        umpanTekan,
                    )}
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-kecil font-bold text-primary">Mode Terang</span>
                        {tema === 'light' ? <Icon name="check" size={16} className="text-brand-ink" /> : null}
                    </div>
                    <p className="mt-1 text-meta text-secondary">Kanvas bersih #F8F9F7 dengan tinta gelap kontras tinggi untuk membaca siang hari.</p>
                </button>

                <button
                    type="button"
                    aria-pressed={tema === 'dark'}
                    onClick={() => pilihTema('dark')}
                    className={kelas(
                        'rounded-kartu border p-4 text-left transition-colors',
                        tema === 'dark' ? 'border-brand-700 bg-brand-50' : 'border-control bg-surface hover:bg-surface-sunken',
                        fokusTerlihat,
                        umpanTekan,
                    )}
                >
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-kecil font-bold text-primary">Mode Gelap AAA</span>
                        {tema === 'dark' ? <Icon name="check" size={16} className="text-brand-ink" /> : null}
                    </div>
                    <p className="mt-1 text-meta text-secondary">Kanvas gelap #0F1311 nyaman untuk mata malam dengan aksen hijau muda kontras tinggi.</p>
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

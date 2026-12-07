import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Alert } from './Alert';
import { Button } from './Button';
import { Icon } from './Icon';
import { TombolIkon } from './TombolIkon';

interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let promptTertahan: BeforeInstallPromptEvent | null = null;
const pendengarPrompt = new Set<() => void>();

if (typeof window !== 'undefined') {
    window.addEventListener('beforeinstallprompt', (event) => {
        event.preventDefault();
        promptTertahan = event as BeforeInstallPromptEvent;
        pendengarPrompt.forEach((fn) => fn());
    });
}

export type StatusPasangPwa = 'siap' | 'memasang' | 'terpasang' | 'panduan';

/**
 * Mengelola state pemasangan Aplikasi Web Progresif (PWA) secara nyata:
 * membaca event beforeinstallprompt bila didukung peramban (Chrome/Edge/Android/Windows),
 * mendeteksi mode standalone bila sudah terpasang, dan menyediakan panduan manual
 * jujur untuk Safari iOS tanpa tautan toko aplikasi palsu.
 */
export function usePasangPwa() {
    const [bisaPrompt, setBisaPrompt] = useState(() => promptTertahan !== null);
    const [status, setStatus] = useState<StatusPasangPwa>(() => {
        if (typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches) {
            return 'terpasang';
        }
        return 'siap';
    });

    useEffect(() => {
        const sinkron = () => setBisaPrompt(promptTertahan !== null);
        const saatTerpasang = () => {
            promptTertahan = null;
            setBisaPrompt(false);
            setStatus('terpasang');
        };

        pendengarPrompt.add(sinkron);
        window.addEventListener('appinstalled', saatTerpasang);

        return () => {
            pendengarPrompt.delete(sinkron);
            window.removeEventListener('appinstalled', saatTerpasang);
        };
    }, []);

    async function pasangSekarang() {
        if (status === 'terpasang') {
            return;
        }

        if (promptTertahan) {
            setStatus('memasang');
            try {
                await promptTertahan.prompt();
                const hasil = await promptTertahan.userChoice;
                promptTertahan = null;
                setBisaPrompt(false);
                setStatus(hasil.outcome === 'accepted' ? 'terpasang' : 'panduan');
            } catch {
                setStatus('panduan');
            }
            return;
        }

        setStatus('panduan');
    }

    const resetStatus = useCallback(() => {
        setStatus((sekarang) => (sekarang === 'panduan' ? 'siap' : sekarang));
    }, []);

    return { bisaPrompt, status, pasangSekarang, resetStatus };
}

const fiturMobile = [
    {
        ikon: 'pos' as const,
        judul: 'Pelacakan GPS langsung',
        keterangan: 'Rekam jalur, jarak tempuh, durasi bergerak, dan kedatangan di tiap pos.',
    },
    {
        ikon: 'map-trifold' as const,
        judul: 'Peta luring di jalur',
        keterangan: 'Paket jalur dan urutan pos tetap terbaca ketika sinyal seluler hilang.',
    },
    {
        ikon: 'check' as const,
        judul: 'Mode lapangan kontras tinggi',
        keterangan: 'Tampilan 7:1 yang mudah dibaca di bawah terik matahari atau senter malam.',
    },
    {
        ikon: 'check' as const,
        judul: 'Sinkron otomatis dengan web',
        keterangan: 'Rencana trip dan daftar persiapan dari desktop langsung hadir di ponsel.',
    },
];

interface ModalPasangMobileProps {
    terbuka: boolean;
    onTutup: () => void;
}

/**
 * Modal global "Pasang Memount Mobile" (Figma W1-05/06/07 dan Konten Pasang Mobile.png).
 * Memakai <dialog> asli dengan showModal() sehingga fokus terkurung dan Escape menutup.
 */
export function ModalPasangMobile({ terbuka, onTutup }: ModalPasangMobileProps) {
    const ref = useRef<HTMLDialogElement>(null);
    const id = useId();
    const { bisaPrompt, status, pasangSekarang, resetStatus } = usePasangPwa();

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) {
            return;
        }
        if (terbuka && !dialog.open) {
            dialog.showModal();
        } else if (!terbuka && dialog.open) {
            dialog.close();
        }
    }, [terbuka]);

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) {
            return;
        }
        const saatTutup = () => {
            resetStatus();
            onTutup();
        };
        dialog.addEventListener('close', saatTutup);
        return () => dialog.removeEventListener('close', saatTutup);
    }, [onTutup, resetStatus]);

    return (
        <dialog
            ref={ref}
            aria-labelledby={`${id}-judul`}
            aria-describedby={`${id}-ringkas`}
            onClick={(e) => {
                if (e.target === e.currentTarget) {
                    e.currentTarget.close();
                }
            }}
            className="dialog-tengah m-auto! w-[calc(100%-2rem)] max-w-xl rounded-utama border border-subtle bg-surface p-0 text-primary shadow-overlay"
        >
            <div className="flex items-start justify-between gap-3 border-b border-subtle px-5 py-4 sm:px-6">
                <div className="min-w-0">
                    <p className="text-label font-bold text-brand-ink">Aplikasi Web Progresif (PWA)</p>
                    <h2 id={`${id}-judul`} className="mt-0.5 text-judul-kartu text-primary">
                        Pasang Memount Mobile
                    </h2>
                    <p id={`${id}-ringkas`} className="mt-1 text-kecil text-secondary">
                        Pasang langsung dari peramban ke layar utama ponsel atau desktop tanpa toko aplikasi.
                    </p>
                </div>
                <TombolIkon ikon="x" label="Tutup jendela pasang aplikasi" varian="polos" onClick={() => ref.current?.close()} />
            </div>

            <div className="space-y-4 px-5 py-5 sm:px-6">
                <div className="grid gap-3 sm:grid-cols-2">
                    {fiturMobile.map((item) => (
                        <div key={item.judul} className="rounded-kartu border border-subtle bg-surface-sunken p-3.5">
                            <div className="flex items-center gap-2 text-brand-ink">
                                <Icon name={item.ikon} size={20} />
                                <p className="text-kecil font-bold text-primary">{item.judul}</p>
                            </div>
                            <p className="mt-1.5 text-meta text-secondary">{item.keterangan}</p>
                        </div>
                    ))}
                </div>

                <div aria-live="polite" className="empty:hidden">
                    {status === 'memasang' ? (
                        <Alert variant="info" title="Aplikasi Memount sedang dipasang">
                            Ikuti konfirmasi peramban untuk menambahkan ikon Memount ke layar utama perangkat Anda.
                        </Alert>
                    ) : null}

                    {status === 'terpasang' ? (
                        <Alert variant="success" title="Memount sudah terpasang di perangkat ini">
                            Buka ikon Memount dari layar utama ponsel saat berangkat untuk akses penuh mode lapangan dan pelacakan GPS.
                        </Alert>
                    ) : null}

                    {status === 'panduan' ? (
                        <div className="rounded-kartu border border-subtle bg-surface-sunken p-4">
                            <p className="text-kecil font-bold text-primary">Cara pasang cepat di peramban Anda</p>
                            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-meta text-secondary">
                                <li>
                                    <strong className="text-primary">Android (Chrome/Edge):</strong> ketuk menu tiga titik di kanan atas, lalu pilih{' '}
                                    <strong className="text-primary">Tambahkan ke layar utama</strong> atau <strong className="text-primary">Instal aplikasi</strong>.
                                </li>
                                <li>
                                    <strong className="text-primary">iPhone / iPad (Safari):</strong> ketuk tombol <strong className="text-primary">Bagikan</strong>,
                                    lalu pilih <strong className="text-primary">Tambah ke Layar Utama</strong>.
                                </li>
                                <li>
                                    <strong className="text-primary">Windows / macOS (Chrome/Edge):</strong> klik ikon pasang di sisi kanan bilah alamat peramban.
                                </li>
                            </ol>
                        </div>
                    ) : null}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <Button variant="primary" onClick={pasangSekarang} className="w-full sm:w-auto">
                        <Icon name="arrow-down" size={16} />
                        {status === 'terpasang'
                            ? 'Sudah terpasang di perangkat'
                            : bisaPrompt
                              ? 'Pasang Aplikasi Sekarang (Otomatis)'
                              : 'Lihat Panduan Pasang di Perangkat'}
                    </Button>
                    <Button variant="secondary" onClick={() => ref.current?.close()}>
                        Tutup
                    </Button>
                </div>
            </div>
        </dialog>
    );
}

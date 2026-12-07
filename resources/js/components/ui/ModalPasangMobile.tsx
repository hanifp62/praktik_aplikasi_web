import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Mark } from '@/components/brand/Mark';
import { kelas } from '@/lib/kelas';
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
 * mendeteksi mode standalone bila sudah terpasang, dan menawarkan alur konfirmasi + akses
 * langsung ke Aplikasi Mobile terpisah (`/mobile`).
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

        setStatus('memasang');
    }

    const resetStatus = useCallback(() => {
        setStatus((sekarang) => (sekarang === 'panduan' || sekarang === 'memasang' ? 'siap' : sekarang));
    }, []);

    return { bisaPrompt, status, pasangSekarang, resetStatus };
}

const fiturRingkas = [
    'Live GPS & rekam jalur otomatis',
    'Peta satelit luring tanpa sinyal',
    'Penanda pos & jeda pendakian',
    'Mode Gelap AAA & SOS 112/115',
] as const;

interface ModalPasangMobileProps {
    terbuka: boolean;
    onTutup: () => void;
    /** Tautan tujuan khusus di aplikasi Mobile, mis. `/mobile/mendaki?trip=1` atau `/mobile/jalur/gede-via-cibodas`. */
    tujuanMobile?: string;
}

/**
 * Modal global "Pasang Memount Mobile" sesuai prototipe Figma (W1-06, W1-07, W2-07, Konten Pasang Mobile.png).
 * Memakai <dialog> asli dengan showModal() sehingga fokus terkurung dan Escape menutup.
 */
export function ModalPasangMobile({ terbuka, onTutup, tujuanMobile = '/mobile' }: ModalPasangMobileProps) {
    const ref = useRef<HTMLDialogElement>(null);
    const id = useId();
    const { status, pasangSekarang, resetStatus } = usePasangPwa();
    const [platform, setPlatform] = useState<'android' | 'ios' | null>(null);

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
            setPlatform(null);
            resetStatus();
            onTutup();
        };
        dialog.addEventListener('close', saatTutup);
        return () => dialog.removeEventListener('close', saatTutup);
    }, [onTutup, resetStatus]);

    const tampilKonfirmasi = status === 'memasang' || status === 'terpasang';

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
            className="dialog-tengah m-auto! w-[calc(100%-2rem)] max-w-lg rounded-utama border border-subtle bg-surface p-0 text-primary shadow-overlay"
        >
            <div className="p-6 sm:p-7">
                {tampilKonfirmasi ? (
                    <div className="space-y-5 py-2 text-center">
                        <div className="flex justify-end">
                            <TombolIkon ikon="x" label="Tutup jendela pasang aplikasi" varian="polos" onClick={() => ref.current?.close()} />
                        </div>
                        <span className="mx-auto inline-flex size-16 items-center justify-center rounded-full bg-brand-100 text-brand-900">
                            <Icon name="check" size={32} />
                        </span>
                        <div className="space-y-2">
                            <h2 id={`${id}-judul`} className="text-bagian font-extrabold text-primary">
                                {status === 'terpasang' ? 'Aplikasi Memount terpasang!' : 'Aplikasi Memount siap digunakan!'}
                            </h2>
                            <p id={`${id}-ringkas`} className="mx-auto max-w-sm text-kecil text-secondary">
                                Buka Aplikasi Mobile Memount sekarang untuk pelacakan Live GPS, peta satelit luring, penanda pos, dan kartu darurat 112/115. Riwayat otomatis tersinkron ke Web.
                            </p>
                        </div>
                        <div className="space-y-2.5 pt-2">
                            <Button variant="primary" href={tujuanMobile} className="w-full rounded-full!">
                                <Icon name="device-mobile" size={16} />
                                Buka Memount Mobile sekarang
                            </Button>
                            <Button variant="secondary" onClick={() => ref.current?.close()} className="w-full rounded-full!">
                                Selesai &amp; Lanjut di Web
                            </Button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3.5">
                                <Mark lencana className="size-12" />
                                <div className="min-w-0">
                                    <h2 id={`${id}-judul`} className="text-judul-kartu font-extrabold text-primary">
                                        Pasang Memount Mobile
                                    </h2>
                                    <p id={`${id}-ringkas`} className="text-meta text-secondary">
                                        Pasang otomatis langsung · Tanpa pindai barcode
                                    </p>
                                </div>
                            </div>
                            <TombolIkon ikon="x" label="Tutup jendela pasang aplikasi" varian="polos" onClick={() => ref.current?.close()} />
                        </div>

                        <div className="mt-5 space-y-4">
                            <p className="text-kecil text-secondary">
                                Web desktop digunakan untuk meninjau jalur dan riwayat. Untuk merekam Live GPS serta membuka peta satelit luring saat mendaki, pasang atau buka langsung aplikasi Memount Mobile:
                            </p>

                            <ul className="grid gap-x-4 gap-y-2.5 rounded-kartu bg-surface-sunken p-4 sm:grid-cols-2">
                                {fiturRingkas.map((teks) => (
                                    <li key={teks} className="flex items-center gap-2 text-meta font-semibold text-primary">
                                        <Icon name="check" size={16} className="shrink-0 text-brand-ink" />
                                        <span>{teks}</span>
                                    </li>
                                ))}
                            </ul>

                            <div aria-live="polite" className="empty:hidden">
                                {status === 'panduan' || platform !== null ? (
                                    <div className="rounded-kartu border border-subtle bg-surface-sunken p-4">
                                        <p className="text-kecil font-bold text-primary">
                                            {platform === 'ios'
                                                ? 'Cara pasang di iOS Safari'
                                                : platform === 'android'
                                                  ? 'Cara pasang di Android Chrome / Edge'
                                                  : 'Cara pasang cepat di peramban Anda'}
                                        </p>
                                        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-meta text-secondary">
                                            {platform !== 'ios' ? (
                                                <li>
                                                    <strong className="text-primary">Android (Chrome/Edge):</strong> ketuk menu tiga titik di kanan atas, lalu pilih{' '}
                                                    <strong className="text-primary">Tambahkan ke layar utama</strong> atau <strong className="text-primary">Instal aplikasi</strong>.
                                                </li>
                                            ) : null}
                                            {platform !== 'android' ? (
                                                <li>
                                                    <strong className="text-primary">iPhone / iPad (Safari):</strong> ketuk tombol <strong className="text-primary">Bagikan</strong>, lalu pilih{' '}
                                                    <strong className="text-primary">Tambah ke Layar Utama</strong>.
                                                </li>
                                            ) : null}
                                        </ol>
                                    </div>
                                ) : null}
                            </div>

                            <div className="space-y-3 pt-1">
                                <Button variant="primary" onClick={pasangSekarang} className="w-full rounded-full!">
                                    <Icon name="download-simple" size={16} />
                                    Pasang Aplikasi Sekarang (Otomatis)
                                </Button>

                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        aria-pressed={platform === 'android'}
                                        onClick={() => setPlatform((p) => (p === 'android' ? null : 'android'))}
                                        className={kelas(
                                            'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 text-meta font-semibold transition-colors',
                                            platform === 'android'
                                                ? 'border-brand-700 bg-brand-50 text-brand-900'
                                                : 'border-control bg-surface text-primary hover:bg-surface-sunken',
                                        )}
                                    >
                                        <Icon name="device-mobile" size={16} />
                                        <span>Android · Chrome</span>
                                    </button>
                                    <button
                                        type="button"
                                        aria-pressed={platform === 'ios'}
                                        onClick={() => setPlatform((p) => (p === 'ios' ? null : 'ios'))}
                                        className={kelas(
                                            'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 text-meta font-semibold transition-colors',
                                            platform === 'ios'
                                                ? 'border-brand-700 bg-brand-50 text-brand-900'
                                                : 'border-control bg-surface text-primary hover:bg-surface-sunken',
                                        )}
                                    >
                                        <Icon name="device-mobile" size={16} />
                                        <span>iOS · Safari</span>
                                    </button>
                                </div>

                                <div className="flex items-center justify-center pt-1">
                                    <a
                                        href={tujuanMobile}
                                        className="inline-flex min-h-11 items-center gap-1.5 text-meta font-bold text-brand-ink hover:underline"
                                    >
                                        <span>Buka langsung versi Mobile App (/mobile)</span>
                                        <Icon name="caret-right" size={16} />
                                    </a>
                                </div>

                                <p className="flex items-center justify-center gap-1.5 text-center text-label text-muted">
                                    <Icon name="shield-check" size={16} />
                                    <span>Gratis · Sinkron otomatis dengan akun Web Memount Anda</span>
                                </p>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </dialog>
    );
}

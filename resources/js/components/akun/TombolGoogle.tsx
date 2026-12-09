import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { kelas } from '@/lib/kelas';

interface TombolGoogleProps {
    intent: 'web' | 'mobile';
    mode: 'login' | 'register';
    tersedia?: boolean;
    bulatPenuh?: boolean;
}

/**
 * Pemisah "ATAU" dan tombol autentikasi Google OAuth 2.0 (Authorization Code + PKCE).
 * Memakai tautan navigasi penuh (bukan XHR Inertia) agar pengalihan ke accounts.google.com
 * tidak terhambat CORS dan tetap patuh pada CSP ketat aplikasi.
 */
export function TombolGoogle({ intent, mode, tersedia = false, bulatPenuh = false }: TombolGoogleProps) {
    const label = mode === 'register' ? 'Daftar dengan Google' : 'Lanjutkan dengan Google';
    const href = `/auth/google/redirect?intent=${intent}&mode=${mode}`;

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 border-t border-subtle" />
                <span className="text-label font-semibold uppercase tracking-[0.08em] text-muted">ATAU</span>
                <span className="h-px flex-1 border-t border-subtle" />
            </div>

            <a
                href={href}
                className={kelas(
                    'inline-flex min-h-12 w-full items-center justify-center gap-3 border border-control bg-surface px-4 py-3 text-isi font-bold text-primary transition hover:bg-surface-sunken',
                    bulatPenuh ? 'rounded-full' : 'rounded-control',
                    fokusTerlihat,
                    umpanTekan,
                )}
            >
                <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden="true">
                    <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
                    />
                    <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3a7.17 7.17 0 0 1-10.68-3.77H1.39v3.09A12 12 0 0 0 12 24Z"
                    />
                    <path
                        fill="#FBBC05"
                        d="M5.38 14.33a7.2 7.2 0 0 1 0-4.66V6.58H1.39a12 12 0 0 0 0 10.84l3.99-3.09Z"
                    />
                    <path
                        fill="#EA4335"
                        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.39 6.58l3.99 3.09A7.16 7.16 0 0 1 12 4.75Z"
                    />
                </svg>
                <span>{label}</span>
            </a>

            {!tersedia ? (
                <p className="text-center text-label text-muted">
                    Aktif otomatis setelah <code className="font-mono">GOOGLE_CLIENT_ID</code> &amp;{' '}
                    <code className="font-mono">GOOGLE_CLIENT_SECRET</code> diisi di pengaturan server.
                </p>
            ) : null}
        </div>
    );
}

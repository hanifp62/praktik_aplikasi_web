import { Link, router, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { fokusGalat } from '@/components/akun/fokusGalat';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/Field';
import { fokusTerlihat } from '@/components/ui/gaya';
import { GuestLayout } from '@/layouts/GuestLayout';
import { kelas } from '@/lib/kelas';
import { login } from '@/routes';
import type { PropsBersama } from '@/types';

interface Props extends PropsBersama {
    metode: 'totp' | 'email';
    emailTersamar: string;
    status: string | null;
}

/**
 * Halaman tantangan Verifikasi 2 Langkah (MFA) sebelum sesi masuk diterbitkan.
 */
export default function TwoFactorChallenge() {
    const { metode, emailTersamar, status } = usePage<Props>().props;
    const [mengirimUlang, setMengirimUlang] = useState(false);

    const form = useForm({
        code: '',
    });

    const kirim = (e: FormEvent) => {
        e.preventDefault();
        form.post('/two-factor-challenge', {
            onError: (g) => fokusGalat(g, ['code']),
            onFinish: () => form.reset('code'),
        });
    };

    const kirimUlangOtp = () => {
        setMengirimUlang(true);
        router.post('/two-factor-challenge/resend', {}, { onFinish: () => setMengirimUlang(false) });
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-judul-halaman font-extrabold text-primary">Verifikasi 2 Langkah</h1>
                <p className="mt-1.5 text-kecil text-secondary">
                    {metode === 'email'
                        ? `Masukkan kode OTP 6 digit yang dikirim ke ${emailTersamar}, atau salah satu kode pemulihan 8 karakter Anda.`
                        : 'Masukkan kode 6 digit dari aplikasi Authenticator Anda, atau salah satu kode pemulihan 8 karakter.'}
                </p>
            </div>

            {status ? (
                <p role="status" className="rounded-kartu border border-brand-300 bg-brand-100 px-4 py-3 text-meta font-semibold text-brand-900">
                    {status}
                </p>
            ) : null}

            <form onSubmit={kirim} className="space-y-4" noValidate>
                <FormField
                    id="mfa_login_code"
                    name="code"
                    label="Kode Verifikasi atau Kode Pemulihan"
                    autoComplete="one-time-code"
                    placeholder={metode === 'email' ? '6 digit OTP atau XXXX-XXXX' : '6 digit Authenticator atau XXXX-XXXX'}
                    value={form.data.code}
                    onChange={(e) => form.setData('code', e.target.value)}
                    error={form.errors.code}
                />

                <Button type="submit" processing={form.processing} className="w-full justify-center rounded-full!">
                    Verifikasi &amp; masuk
                </Button>
            </form>

            {metode === 'email' ? (
                <div className="flex items-center justify-between gap-3 border-t border-subtle pt-4">
                    <span className="text-label text-secondary">Belum menerima kode?</span>
                    <Button type="button" size="sm" variant="secondary" processing={mengirimUlang} onClick={kirimUlangOtp} className="rounded-full!">
                        Kirim ulang OTP
                    </Button>
                </div>
            ) : null}

            <p className="text-center text-label text-secondary">
                <Link href={login.url()} className={kelas('font-semibold text-brand-ink hover:underline', fokusTerlihat)}>
                    Kembali ke halaman masuk
                </Link>
            </p>
        </div>
    );
}

TwoFactorChallenge.layout = (page: ReactNode) => <GuestLayout>{page}</GuestLayout>;

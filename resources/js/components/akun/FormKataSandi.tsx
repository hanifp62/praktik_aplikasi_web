import { router, useForm } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormField } from '@/components/ui/Field';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { kelas } from '@/lib/kelas';
import { password } from '@/routes/profile';
import { fokusGalat } from './fokusGalat';
import { IsianKataSandi } from './IsianKataSandi';

interface FormKataSandiProps {
    petunjukSandi: string;
    hasManualPassword?: boolean;
    emailTersamar?: string;
    kabarKeamanan?: { purpose: string; teks: string } | null;
}

/**
 * Ganti kata sandi bertingkat:
 * - Mode standar: konfirmasi kata sandi lama.
 * - Mode lupa sandi lama / akun Google: kirim kode OTP 6 digit ke email akun untuk verifikasi.
 */
export function FormKataSandi({
    petunjukSandi,
    hasManualPassword = true,
    emailTersamar,
    kabarKeamanan,
}: FormKataSandiProps) {
    const [mengirimOtp, setMengirimOtp] = useState(false);

    const form = useForm({
        verification_mode: hasManualPassword ? 'password' : 'otp',
        current_password: '',
        otp_code: '',
        password: '',
        password_confirmation: '',
    });

    const kirimOtp = () => {
        setMengirimOtp(true);
        router.post(
            '/profile/security/otp',
            { purpose: 'password_otp' },
            {
                preserveScroll: true,
                onFinish: () => setMengirimOtp(false),
            },
        );
    };

    const kirim = (e: FormEvent) => {
        e.preventDefault();
        form.put(password.url(), {
            preserveScroll: true,
            onError: (g) =>
                fokusGalat(g, [
                    ['current_password', 'update_password_current_password'],
                    ['otp_code', 'update_password_otp_code'],
                    ['password', 'update_password_password'],
                    ['password_confirmation', 'update_password_password_confirmation'],
                ]),
            onSuccess: () => form.reset('current_password', 'otp_code', 'password', 'password_confirmation'),
        });
    };

    const modeOtp = form.data.verification_mode === 'otp';

    return (
        <Card
            title={hasManualPassword ? 'Perbarui Kata Sandi' : 'Atur Kata Sandi Akun'}
            subtitle="Konfirmasi kata sandi lama Anda. Jika lupa kata sandi lama atau akun dibuat lewat Google, verifikasi dengan kode OTP ke email."
        >
            <form onSubmit={kirim} className="max-w-xl space-y-4" noValidate>
                <div role="group" aria-label="Metode verifikasi ubah kata sandi" className="flex flex-wrap gap-2">
                    {hasManualPassword ? (
                        <button
                            type="button"
                            aria-pressed={!modeOtp}
                            onClick={() => form.setData('verification_mode', 'password')}
                            className={kelas(
                                'min-h-11 rounded-full border px-4 text-label font-semibold transition-colors',
                                !modeOtp
                                    ? 'border-brand-700 bg-brand-700 text-on-brand'
                                    : 'border-subtle bg-surface text-secondary hover:border-control hover:text-primary',
                                fokusTerlihat,
                                umpanTekan,
                            )}
                        >
                            Konfirmasi sandi lama
                        </button>
                    ) : null}
                    <button
                        type="button"
                        aria-pressed={modeOtp}
                        onClick={() => form.setData('verification_mode', 'otp')}
                        className={kelas(
                            'min-h-11 rounded-full border px-4 text-label font-semibold transition-colors',
                            modeOtp
                                ? 'border-brand-700 bg-brand-700 text-on-brand'
                                : 'border-subtle bg-surface text-secondary hover:border-control hover:text-primary',
                            fokusTerlihat,
                            umpanTekan,
                        )}
                    >
                        {hasManualPassword ? 'Lupa sandi lama? Pakai kode OTP' : 'Verifikasi lewat kode OTP email'}
                    </button>
                </div>

                {!modeOtp ? (
                    <IsianKataSandi
                        id="update_password_current_password"
                        name="current_password"
                        label="Kata Sandi Saat Ini"
                        autoComplete="current-password"
                        value={form.data.current_password}
                        onChange={(e) => form.setData('current_password', e.target.value)}
                        error={form.errors.current_password}
                    />
                ) : (
                    <div className="space-y-3 rounded-kartu border border-subtle bg-surface-sunken/70 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-label text-secondary">
                                Kirim kode OTP 6 digit ke {emailTersamar ?? 'email akun Anda'} untuk mengonfirmasi penggantian kata sandi.
                            </p>
                            <Button type="button" size="sm" variant="secondary" processing={mengirimOtp} onClick={kirimOtp} className="rounded-full!">
                                Kirim kode OTP
                            </Button>
                        </div>

                        {kabarKeamanan?.purpose === 'password_otp' ? (
                            <p role="status" className="text-label font-semibold text-brand-ink">
                                {kabarKeamanan.teks}
                            </p>
                        ) : null}

                        <FormField
                            id="update_password_otp_code"
                            name="otp_code"
                            label="Kode OTP (6 digit)"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            placeholder="Contoh: 482910"
                            value={form.data.otp_code}
                            onChange={(e) => form.setData('otp_code', e.target.value)}
                            error={form.errors.otp_code}
                        />
                    </div>
                )}

                <IsianKataSandi
                    id="update_password_password"
                    name="password"
                    label="Kata Sandi Baru"
                    hint={petunjukSandi}
                    autoComplete="new-password"
                    value={form.data.password}
                    onChange={(e) => form.setData('password', e.target.value)}
                    error={form.errors.password}
                />

                <IsianKataSandi
                    id="update_password_password_confirmation"
                    name="password_confirmation"
                    label="Konfirmasi Kata Sandi"
                    autoComplete="new-password"
                    value={form.data.password_confirmation}
                    onChange={(e) => form.setData('password_confirmation', e.target.value)}
                    error={form.errors.password_confirmation}
                />

                <div className="flex items-center gap-4">
                    <Button type="submit" processing={form.processing}>Simpan kata sandi</Button>
                    <p role="status" className="text-sm text-secondary">{form.recentlySuccessful ? 'Tersimpan.' : ''}</p>
                </div>
            </form>
        </Card>
    );
}

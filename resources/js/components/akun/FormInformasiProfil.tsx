import { router, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormField } from '@/components/ui/Field';
import { fokusTerlihat, umpanTekan } from '@/components/ui/gaya';
import { kelas } from '@/lib/kelas';
import { update } from '@/routes/profile';
import { send } from '@/routes/verification';
import type { PropsBersama } from '@/types';
import { fokusGalat } from './fokusGalat';
import { tautanTeks } from './gaya';
import { IsianKataSandi } from './IsianKataSandi';

interface FormInformasiProfilProps {
    perluVerifikasi: boolean;
    status: string | null;
    hasManualPassword?: boolean;
    emailTersamar?: string;
    kabarKeamanan?: { purpose: string; teks: string } | null;
}

/**
 * Nama dan email akun. Mengubah nama langsung tersimpan; mengubah email selalu mewajibkan
 * verifikasi bertingkat (kata sandi saat ini atau kode OTP 6 digit ke email saat ini).
 */
export function FormInformasiProfil({
    perluVerifikasi,
    status,
    hasManualPassword = true,
    emailTersamar,
    kabarKeamanan,
}: FormInformasiProfilProps) {
    const { auth } = usePage<PropsBersama>().props;
    const emailAwal = (auth.user?.email ?? '').trim().toLowerCase();
    const [mengirimOtp, setMengirimOtp] = useState(false);

    const form = useForm({
        name: auth.user?.name ?? '',
        email: auth.user?.email ?? '',
        verification_mode: hasManualPassword ? 'password' : 'otp',
        current_password: '',
        otp_code: '',
    });

    const emailBerubah = form.data.email.trim().toLowerCase() !== emailAwal;

    const kirimOtp = () => {
        setMengirimOtp(true);
        router.post(
            '/profile/security/otp',
            {
                purpose: 'email_change_otp',
                target_value: form.data.email.trim().toLowerCase(),
            },
            {
                preserveScroll: true,
                onFinish: () => setMengirimOtp(false),
            },
        );
    };

    const kirim = (e: FormEvent) => {
        e.preventDefault();
        form.patch(update.url(), {
            preserveScroll: true,
            onError: (g) => fokusGalat(g, ['name', 'email', 'current_password', 'otp_code']),
            onSuccess: () => {
                form.setData('current_password', '');
                form.setData('otp_code', '');
            },
        });
    };

    return (
        <Card title="Informasi Profil" subtitle="Perbarui nama akun. Perubahan alamat email wajib dikonfirmasi dengan kata sandi atau kode OTP email.">
            <form onSubmit={kirim} className="max-w-xl space-y-4" noValidate>
                <FormField
                    name="name"
                    label="Nama"
                    required
                    autoComplete="name"
                    value={form.data.name}
                    onChange={(e) => form.setData('name', e.target.value)}
                    error={form.errors.name}
                />

                <div>
                    <FormField
                        name="email"
                        label="Email"
                        type="email"
                        required
                        autoComplete="username"
                        value={form.data.email}
                        onChange={(e) => form.setData('email', e.target.value)}
                        error={form.errors.email}
                    />

                    {perluVerifikasi ? (
                        <div className="mt-2 text-sm text-primary">
                            <p>
                                Alamat email Anda belum diverifikasi.{' '}
                                <button type="button" onClick={() => router.post(send.url(), {}, { preserveScroll: true })} className={tautanTeks}>
                                    Klik di sini untuk mengirim ulang email verifikasi.
                                </button>
                            </p>
                            <p role="status" className="mt-2 font-medium text-brand-ink">
                                {status === 'verification-link-sent' ? 'Tautan verifikasi baru sudah dikirim ke alamat email Anda.' : ''}
                            </p>
                        </div>
                    ) : null}
                </div>

                {emailBerubah ? (
                    <div className="space-y-3 rounded-kartu border border-subtle bg-surface-sunken/70 p-4">
                        <p className="text-meta font-bold text-primary">Konfirmasi perubahan email</p>
                        <p className="text-label text-secondary">
                            Demi perlindungan akun, konfirmasi identitas Anda sebelum mengganti alamat email.
                        </p>

                        {hasManualPassword ? (
                            <div role="group" aria-label="Metode konfirmasi perubahan email" className="flex flex-wrap gap-2">
                                {[
                                    { nilai: 'password', label: 'Konfirmasi kata sandi' },
                                    { nilai: 'otp', label: 'Kode OTP ke email lama' },
                                ].map((opsi) => {
                                    const aktif = form.data.verification_mode === opsi.nilai;
                                    return (
                                        <button
                                            key={opsi.nilai}
                                            type="button"
                                            aria-pressed={aktif}
                                            onClick={() => form.setData('verification_mode', opsi.nilai)}
                                            className={kelas(
                                                'min-h-11 rounded-full border px-3.5 text-label font-semibold transition-colors',
                                                aktif
                                                    ? 'border-brand-700 bg-brand-700 text-on-brand'
                                                    : 'border-subtle bg-surface text-secondary hover:border-control hover:text-primary',
                                                fokusTerlihat,
                                                umpanTekan,
                                            )}
                                        >
                                            {opsi.label}
                                        </button>
                                    );
                                })}
                            </div>
                        ) : null}

                        {form.data.verification_mode === 'password' && hasManualPassword ? (
                            <IsianKataSandi
                                id="email_change_current_password"
                                name="current_password"
                                label="Kata Sandi Saat Ini"
                                autoComplete="current-password"
                                value={form.data.current_password}
                                onChange={(e) => form.setData('current_password', e.target.value)}
                                error={form.errors.current_password}
                            />
                        ) : (
                            <div className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-label text-secondary">
                                        Kode OTP 6 digit akan dikirim ke {emailTersamar ?? auth.user?.email}.
                                    </p>
                                    <Button type="button" size="sm" variant="secondary" processing={mengirimOtp} onClick={kirimOtp} className="rounded-full!">
                                        Kirim kode OTP
                                    </Button>
                                </div>
                                {kabarKeamanan?.purpose === 'email_change_otp' ? (
                                    <p role="status" className="text-label font-semibold text-brand-ink">
                                        {kabarKeamanan.teks}
                                    </p>
                                ) : null}
                                <FormField
                                    id="email_change_otp_code"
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
                    </div>
                ) : null}

                <div className="flex items-center gap-4">
                    <Button type="submit" processing={form.processing}>Simpan</Button>
                    <p role="status" className="text-sm text-secondary">{form.recentlySuccessful ? 'Tersimpan.' : ''}</p>
                </div>
            </form>
        </Card>
    );
}

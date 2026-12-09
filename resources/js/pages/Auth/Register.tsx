import { useForm, usePage } from '@inertiajs/react';
import type { FormEvent, ReactNode } from 'react';
import { IsianKataSandi } from '@/components/akun/IsianKataSandi';
import { TombolGoogle } from '@/components/akun/TombolGoogle';
import { fokusGalat } from '@/components/akun/fokusGalat';
import { judulTamu, tautanTeks } from '@/components/akun/gaya';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { Tautan } from '@/components/ui/Tautan';
import { GuestLayout } from '@/layouts/GuestLayout';
import { login } from '@/routes';
import { store } from '@/routes/register';
import type { PropsBersama } from '@/types';

interface Props extends PropsBersama {
    petunjukSandi: string;
    googleAuthTersedia?: boolean;
}

/** Daftar akun Memount: empat isian dengan petunjuk panjang kata sandi sejak awal plus Google OAuth. */
export default function Register() {
    const { petunjukSandi, googleAuthTersedia, errors } = usePage<Props>().props;
    const form = useForm({ name: '', email: '', password: '', password_confirmation: '' });
    const galatGoogle = typeof errors.google === 'string' ? errors.google : null;

    const kirim = (e: FormEvent) => {
        e.preventDefault();
        form.post(store.url(), {
            onError: (g) => fokusGalat(g, ['name', 'email', 'password', 'password_confirmation']),
            onFinish: () => form.reset('password', 'password_confirmation'),
        });
    };

    return (
        <>
            <h1 className={judulTamu}>Buat akun Memount</h1>
            <p className="mt-1.5 text-kecil text-secondary">
                Siapkan profil pendakian Anda agar setiap jalur dinilai terhadap pengalaman nyata Anda.
            </p>

            {galatGoogle ? (
                <p role="alert" className="mt-4 flex items-start gap-2 rounded-control border border-danger-300 bg-danger-100 px-3.5 py-2.5 text-kecil font-semibold text-danger-900">
                    <Icon name="warning" size={20} className="mt-0.5 shrink-0" />
                    <span>{galatGoogle}</span>
                </p>
            ) : null}

            <form onSubmit={kirim} className="mt-5 space-y-4" noValidate>
                <FormField
                    name="name"
                    label="Nama"
                    required
                    autoFocus
                    autoComplete="name"
                    value={form.data.name}
                    onChange={(e) => form.setData('name', e.target.value)}
                    error={form.errors.name}
                />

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

                <IsianKataSandi
                    id="password"
                    name="password"
                    label="Kata Sandi"
                    hint={petunjukSandi}
                    required
                    autoComplete="new-password"
                    value={form.data.password}
                    onChange={(e) => form.setData('password', e.target.value)}
                    error={form.errors.password}
                />

                <IsianKataSandi
                    id="password_confirmation"
                    name="password_confirmation"
                    label="Konfirmasi Kata Sandi"
                    required
                    autoComplete="new-password"
                    value={form.data.password_confirmation}
                    onChange={(e) => form.setData('password_confirmation', e.target.value)}
                    error={form.errors.password_confirmation}
                />

                <Button type="submit" processing={form.processing} className="w-full rounded-full!">
                    Daftar
                </Button>
            </form>

            <div className="mt-5">
                <TombolGoogle intent="web" mode="register" tersedia={Boolean(googleAuthTersedia)} bulatPenuh />
            </div>

            <p className="mt-5 text-kecil text-secondary">
                Sudah punya akun?{' '}
                <Tautan href={login.url()} className={tautanTeks}>
                    Masuk di sini
                </Tautan>
            </p>
        </>
    );
}

Register.layout = (page: ReactNode) => <GuestLayout>{page}</GuestLayout>;

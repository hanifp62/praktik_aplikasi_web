import { router, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { TombolGoogle } from '@/components/akun/TombolGoogle';
import { fokusGalat } from '@/components/akun/fokusGalat';
import { judulTamu, tautanTeks } from '@/components/akun/gaya';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { Tautan } from '@/components/ui/Tautan';
import { fokusTerlihat } from '@/components/ui/gaya';
import { GuestLayout } from '@/layouts/GuestLayout';
import { kelas } from '@/lib/kelas';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';
import type { PropsBersama } from '@/types';

interface Props extends PropsBersama {
    status: string | null;
    bolehMasukContoh?: boolean;
    googleAuthTersedia?: boolean;
}

/**
 * Halaman Masuk sesuai prototipe Figma (W1-04):
 * isian latar sumur bersih, pengalih tampilkan sandi berikon mata di sisi kanan,
 * tombol penuh bulat Masuk ke Memount, autentikasi Google OAuth 2.0 + PKCE, dan
 * opsi masuk satu-klik akun pratinjau khusus di lingkungan data contoh SQLite.
 */
export default function Login() {
    const { status, bolehMasukContoh, googleAuthTersedia, errors } = usePage<Props>().props;
    const [sandiTerlihat, setSandiTerlihat] = useState(false);
    const [masukContoh, setMasukContoh] = useState(false);
    const form = useForm({ email: '', password: '', remember: false });
    const galatGoogle = typeof errors.google === 'string' ? errors.google : null;

    const kirim = (e: FormEvent) => {
        e.preventDefault();
        form.post(store.url(), {
            onError: (g) => fokusGalat(g, ['email', 'password']),
            onFinish: () => form.reset('password'),
        });
    };

    const masukAkunPratinjau = () => {
        setMasukContoh(true);
        router.post('/pratinjau/masuk-demo', {}, { onFinish: () => setMasukContoh(false) });
    };

    return (
        <>
            <h1 className={judulTamu}>Selamat datang kembali</h1>
            <p className="mt-1.5 text-kecil text-secondary">
                Tinjau riwayat pendakian, kecocokan jalur, dan peta Anda di layar lebar.
            </p>

            {status ? (
                <p role="status" className="mt-4 rounded-control bg-brand-100 px-3.5 py-2.5 text-kecil font-semibold text-brand-900">
                    {status}
                </p>
            ) : null}

            {galatGoogle ? (
                <p role="alert" className="mt-4 flex items-start gap-2 rounded-control border border-danger-300 bg-danger-100 px-3.5 py-2.5 text-kecil font-semibold text-danger-900">
                    <Icon name="warning" size={20} className="mt-0.5 shrink-0" />
                    <span>{galatGoogle}</span>
                </p>
            ) : null}

            <form onSubmit={kirim} className="mt-6 space-y-4" noValidate>
                <div>
                    <label htmlFor="email" className="block text-meta font-bold text-primary">
                        Email
                    </label>
                    <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        autoFocus
                        autoComplete="username"
                        value={form.data.email}
                        onChange={(e) => form.setData('email', e.target.value)}
                        aria-invalid={form.errors.email ? 'true' : undefined}
                        placeholder="nama@contoh.id"
                        className="mt-1.5 min-h-12 w-full rounded-control border border-subtle bg-surface-sunken px-4 py-3 text-isi text-primary placeholder:text-muted focus:border-brand-600 focus:bg-surface focus:ring-2 focus:ring-brand-600"
                    />
                    {form.errors.email ? <p className="mt-1.5 text-meta font-semibold text-danger-900">{form.errors.email}</p> : null}
                </div>

                <div>
                    <label htmlFor="password" className="block text-meta font-bold text-primary">
                        Kata sandi
                    </label>
                    <div className="relative mt-1.5">
                        <input
                            id="password"
                            name="password"
                            type={sandiTerlihat ? 'text' : 'password'}
                            required
                            autoComplete="current-password"
                            value={form.data.password}
                            onChange={(e) => form.setData('password', e.target.value)}
                            aria-invalid={form.errors.password ? 'true' : undefined}
                            placeholder="Masukkan kata sandi"
                            className="min-h-12 w-full rounded-control border border-subtle bg-surface-sunken py-3 pl-4 pr-12 text-isi text-primary placeholder:text-muted focus:border-brand-600 focus:bg-surface focus:ring-2 focus:ring-brand-600"
                        />
                        <button
                            type="button"
                            onClick={() => setSandiTerlihat((v) => !v)}
                            aria-label={sandiTerlihat ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                            className={kelas(
                                'absolute right-1 top-1/2 inline-flex min-h-11 min-w-11 -translate-y-1/2 items-center justify-center rounded-control text-secondary hover:text-primary',
                                fokusTerlihat,
                            )}
                        >
                            <Icon name={sandiTerlihat ? 'eye-slash' : 'eye'} size={20} />
                        </button>
                    </div>
                    {form.errors.password ? <p className="mt-1.5 text-meta font-semibold text-danger-900">{form.errors.password}</p> : null}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor="remember" className="inline-flex min-h-11 items-center gap-2">
                        <Checkbox
                            id="remember"
                            name="remember"
                            checked={form.data.remember}
                            onChange={(e) => form.setData('remember', e.target.checked)}
                        />
                        <span className="text-kecil text-secondary">Ingat saya</span>
                    </label>
                    <Tautan href={request.url()} className={tautanTeks}>
                        Lupa kata sandi?
                    </Tautan>
                </div>

                <Button type="submit" processing={form.processing} className="w-full rounded-full!">
                    Masuk ke Memount
                </Button>

                {bolehMasukContoh ? (
                    <Button
                        type="button"
                        variant="secondary"
                        processing={masukContoh}
                        onClick={masukAkunPratinjau}
                        className="w-full rounded-full!"
                    >
                        Masuk akun pratinjau (Budi Setiawan)
                    </Button>
                ) : null}
            </form>

            <div className="mt-5">
                <TombolGoogle intent="web" mode="login" tersedia={Boolean(googleAuthTersedia)} bulatPenuh />
            </div>

            <p className="mt-5 text-kecil text-secondary">
                Belum punya akun?{' '}
                <Tautan href={register.url()} className={tautanTeks}>
                    Daftar sekarang
                </Tautan>
            </p>
        </>
    );
}

Login.layout = (page: ReactNode) => <GuestLayout>{page}</GuestLayout>;

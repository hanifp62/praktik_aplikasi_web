<?php

namespace App\Http\Controllers\Profile;

use App\Actions\Logout;
use App\Enums\InterestRegion;
use App\Enums\PreferredDuration;
use App\Enums\TripType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Profile\DestroyAccountRequest;
use App\Http\Requests\Profile\UpdateHikingPreferencesRequest;
use App\Http\Requests\Profile\UpdatePasswordRequest;
use App\Http\Requests\Profile\UpdateProfileRequest;
use App\Http\Requests\Profile\UpdateTrackPreferenceRequest;
use App\Models\AuditLog;
use App\Models\Mountain;
use App\Services\AccountDeletionService;
use App\Services\Auth\AccountSecurityService;
use App\Services\Auth\TotpService;
use App\Services\Profil\HalamanProfil;
use App\Support\PetunjukKataSandi;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Halaman Profil: identitas, pengalaman, preferensi daerah & gunung tujuan yang dapat diubah
 * kapan saja, perlengkapan pribadi, tampilan, perangkat mobile, keamanan akun bertingkat
 * (step-up, OTP email, nomor HP, MFA TOTP/Email), dan penghapusan akun.
 */
class ProfileController extends Controller
{
    public function edit(Request $request, HalamanProfil $halaman, TotpService $totp): Response
    {
        $user = $request->user()->loadMissing(['profile', 'experience', 'preference.targetMountain']);
        $preferensi = $user->preference;

        $daftarProvinsi = Mountain::query()
            ->whereHas('trails', fn ($q) => $q->published())
            ->whereNotNull('province')
            ->where('province', '!=', '')
            ->distinct()
            ->orderBy('province')
            ->pluck('province')
            ->values()
            ->all();

        $daftarGunung = Mountain::query()
            ->whereNull('archived_at')
            ->whereHas('trails', fn ($q) => $q->published())
            ->orderBy('name')
            ->get(['id', 'name', 'slug', 'province', 'elevation_mdpl'])
            ->map(fn (Mountain $m) => [
                'id' => $m->id,
                'nama' => $m->name,
                'slug' => $m->slug,
                'provinsi' => $m->province ?? '',
                'kawasan' => InterestRegion::fromProvince($m->province)?->value,
                'mdpl' => $m->elevation_mdpl,
            ])
            ->values()
            ->all();

        $rahasiaSetup = $request->session()->get('mfa_setup_secret');
        $metodeSetup = $request->session()->get('mfa_setup_method');
        $setupMfa = null;

        if ($metodeSetup === 'totp' && is_string($rahasiaSetup) && $rahasiaSetup !== '') {
            $setupMfa = [
                'metode' => 'totp',
                'rahasia' => $rahasiaSetup,
                'uri' => $totp->provisioningUri($user->email, $rahasiaSetup),
            ];
        } elseif ($metodeSetup === 'email') {
            $setupMfa = [
                'metode' => 'email',
                'rahasia' => null,
                'uri' => null,
            ];
        }

        return Inertia::render('Profile/Edit', [
            'title' => 'Profil Akun',
            'status' => $request->session()->get('status'),
            'perluVerifikasi' => $user instanceof MustVerifyEmail && ! $user->hasVerifiedEmail(),
            'rekamJejak' => (bool) $preferensi?->record_track,
            'pesanJejak' => $request->session()->get('status-jejak'),
            'petunjukSandi' => PetunjukKataSandi::teks(),
            'perangkatMobile' => $user->mobileApiTokens()
                ->active()
                ->latest('last_sync_at')
                ->limit(10)
                ->get()
                ->map(fn ($token) => [
                    'id' => $token->id,
                    'nama' => $token->device_name,
                    'platform' => $token->platform,
                    'paketLuring' => $token->offline_packs ?? [],
                    'sinkronTerakhir' => $token->last_sync_at?->copy()->timezone('Asia/Jakarta')->locale('id')->diffForHumans() ?? 'Baru tersambung',
                ])
                ->values()
                ->all(),
            'preferensiJelajah' => [
                'nilai' => [
                    'region_preference' => $user->profile?->region_preference ?? $preferensi?->region_preference ?? '',
                    'interest_regions' => array_map(fn (InterestRegion $w) => $w->value, InterestRegion::dari($preferensi?->interest_regions)),
                    'preferred_trip_type' => $preferensi?->preferred_trip_type?->value ?? TripType::CAMPING->value,
                    'preferred_duration' => $preferensi?->preferred_duration?->value ?? '',
                    'target_mountain_id' => $preferensi?->target_mountain_id,
                    'target_mountain_name' => $preferensi?->targetMountain?->name,
                ],
                'pilihan' => [
                    'provinsi' => $daftarProvinsi,
                    'wilayah' => array_map(fn (InterestRegion $w) => [
                        'nilai' => $w->value,
                        'label' => $w->label(),
                        'provinsi' => $w->provinces(),
                    ], InterestRegion::cases()),
                    'gunung' => $daftarGunung,
                    'jenisTrip' => array_map(fn (TripType $j) => ['nilai' => $j->value, 'label' => $j->labelPendek()], TripType::cases()),
                    'durasi' => array_map(fn (PreferredDuration $d) => ['nilai' => $d->value, 'label' => $d->label()], PreferredDuration::cases()),
                ],
            ],
            'keamanan' => [
                'emailTersamar' => AccountSecurityService::maskEmail($user->email),
                'hasManualPassword' => (bool) ($user->has_manual_password ?? true),
                'hasGoogleLink' => filled($user->google_id),
                'phone' => $user->phone,
                'phoneTersamar' => AccountSecurityService::maskPhone($user->phone),
                'phoneTerverifikasi' => $user->phone_verified_at !== null,
                'mfaAktif' => $user->hasMfaEnabled(),
                'mfaMetode' => $user->mfa_method,
                'sisaKodePemulihan' => is_array($user->mfa_recovery_codes) ? count($user->mfa_recovery_codes) : 0,
                'setupMfa' => $setupMfa,
                'kodePemulihanBaru' => $request->session()->get('mfa_recovery_codes_once'),
                'kabarKeamanan' => $request->session()->get('kabar-keamanan'),
            ],
            ...$halaman->untuk($user, $request->session()->get('kabar-profil')),
        ]);
    }

    /**
     * Memperbarui preferensi daerah, wilayah minat, gaya pendakian, dan gunung tujuan
     * langsung dari halaman Profil agar rekomendasi Jelajah dan Peta tidak terkunci.
     */
    public function updateHikingPreferences(UpdateHikingPreferencesRequest $request): RedirectResponse
    {
        $user = $request->user();
        $data = $request->validated();
        $region = isset($data['region_preference']) && trim((string) $data['region_preference']) !== ''
            ? trim((string) $data['region_preference'])
            : null;
        $targetMountainId = $data['target_mountain_id'] ?? null;
        $targetMountain = $targetMountainId !== null ? Mountain::query()->find($targetMountainId) : null;

        if ($region === null && $targetMountain !== null && filled($targetMountain->province)) {
            $region = trim((string) $targetMountain->province);
        }

        // Selaraskan kawasan minat dengan daerah utama dan gunung tujuan agar tidak bertentangan.
        $kodeWilayah = $request->wilayah() ?? [];
        if ($region !== null && ($kawasanDaerah = InterestRegion::fromProvince($region)) !== null) {
            $kodeWilayah[] = $kawasanDaerah->value;
        }
        if ($targetMountain !== null && ($kawasanGunung = InterestRegion::fromProvince($targetMountain->province)) !== null) {
            $kodeWilayah[] = $kawasanGunung->value;
        }
        $wilayahSelaras = array_map(fn (InterestRegion $w) => $w->value, InterestRegion::dari($kodeWilayah));

        DB::transaction(function () use ($user, $data, $region, $targetMountainId, $wilayahSelaras): void {
            $user->profile()->updateOrCreate(
                ['user_id' => $user->id],
                ['region_preference' => $region],
            );

            $user->preference()->updateOrCreate(
                ['user_id' => $user->id],
                [
                    'region_preference' => $region,
                    'interest_regions' => $wilayahSelaras === [] ? null : $wilayahSelaras,
                    'preferred_trip_type' => $data['preferred_trip_type'],
                    'preferred_duration' => ($data['preferred_duration'] ?? '') !== '' ? $data['preferred_duration'] : null,
                    'target_mountain_id' => $targetMountainId,
                ],
            );
        });

        return to_route('profile')->with('status', 'Preferensi daerah dan gunung tujuan diperbarui.');
    }

    public function update(UpdateProfileRequest $request, AccountSecurityService $security): RedirectResponse
    {
        $user = $request->user();
        $validated = $request->validated();
        $emailBaru = mb_strtolower(trim($validated['email']));
        $emailBerubah = $emailBaru !== mb_strtolower($user->email);

        if ($emailBerubah) {
            $mode = ($validated['verification_mode'] ?? 'password') === 'otp' ? 'otp' : 'password';

            if ($mode === 'password' && ! ($user->has_manual_password ?? true)) {
                throw ValidationException::withMessages([
                    'otp_code' => 'Akun Google yang belum memiliki kata sandi wajib mengonfirmasi perubahan email menggunakan kode OTP yang dikirim ke email saat ini.',
                ]);
            }

            $security->verifyStepUp(
                $user,
                $mode,
                $validated['current_password'] ?? null,
                $validated['otp_code'] ?? null,
                AccountSecurityService::PURPOSE_EMAIL_CHANGE_OTP,
                $emailBaru,
            );
        }

        $emailLama = $user->email;
        $user->fill([
            'name' => $validated['name'],
            'email' => $emailBaru,
        ]);

        if ($emailBerubah) {
            $user->email_verified_at = null;
        }

        $user->save();

        if ($emailBerubah) {
            AuditLog::create([
                'actor_id' => $user->id,
                'action' => 'account.email_updated',
                'entity_type' => $user->getMorphClass(),
                'entity_id' => $user->id,
                'before' => ['email_masked' => AccountSecurityService::maskEmail($emailLama)],
                'after' => ['email_masked' => AccountSecurityService::maskEmail($emailBaru)],
                'ip_address' => $request->ip(),
            ]);
        }

        return to_route('profile')->with('status', $emailBerubah
            ? 'Email akun diperbarui. Silakan verifikasi alamat email baru Anda.'
            : 'Informasi profil diperbarui.');
    }

    public function password(UpdatePasswordRequest $request, AccountSecurityService $security): RedirectResponse
    {
        $user = $request->user();

        if ($request->verificationMode() === 'otp') {
            $security->verifyStepUp(
                $user,
                'otp',
                null,
                $request->validated('otp_code'),
                AccountSecurityService::PURPOSE_PASSWORD_OTP,
            );
        }

        $user->forceFill([
            'password' => Hash::make($request->validated('password')),
            'has_manual_password' => true,
        ])->save();

        $request->session()->regenerate();
        $security->revokeOtherSessionsAndTokens($user, $request->session()->getId());

        AuditLog::create([
            'actor_id' => $user->id,
            'action' => 'account.password_updated',
            'entity_type' => $user->getMorphClass(),
            'entity_id' => $user->id,
            'before' => null,
            'after' => ['verification_mode' => $request->verificationMode()],
            'ip_address' => $request->ip(),
        ]);

        return to_route('profile')->with('status', 'Kata sandi diperbarui. Sesi perangkat lain telah dikeluarkan untuk keamanan akun.');
    }

    /**
     * Cabut seluruh token perangkat mobile aktif dan sesi web lainnya.
     */
    public function logoutAll(Request $request, Logout $logout): RedirectResponse
    {
        $user = $request->user();
        $user->mobileApiTokens()->active()->update(['revoked_at' => now()]);
        $logout();

        return redirect('/login')->with('status', 'Anda sudah keluar dari semua sesi Web dan perangkat Mobile.');
    }

    /**
     * Perekaman default mati dan hanya menyala atas keputusan pendaki.
     */
    public function preference(UpdateTrackPreferenceRequest $request): RedirectResponse
    {
        $user = $request->user();
        $rekam = $request->boolean('record_track');

        $user->preference()->updateOrCreate(
            ['user_id' => $user->id],
            ['record_track' => $rekam]
        );

        return to_route('profile')->with('status-jejak', $rekam
            ? 'Perekaman jejak dinyalakan untuk mode lapangan yang dibuka dengan sinyal sesudah ini.'
            : 'Perekaman jejak dimatikan untuk mode lapangan yang dibuka dengan sinyal sesudah ini. Titik yang belum terkirim tetap di perangkat dan tidak diterima Memount selama perekaman mati; jejak yang sudah tersimpan di Memount tidak ikut terhapus.');
    }

    public function destroy(DestroyAccountRequest $request, Logout $logout, AccountDeletionService $penghapusAkun): RedirectResponse
    {
        $user = $request->user();
        $logout();
        $penghapusAkun->hapus($user);

        return redirect('/')->header('Clear-Site-Data', '"storage"');
    }
}

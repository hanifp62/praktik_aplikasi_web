<?php

use App\Http\Controllers\Admin\AnalyticsController;
use App\Http\Controllers\Admin\AuditLogController;
use App\Http\Controllers\Admin\AuthorityController;
use App\Http\Controllers\Admin\AuthorityMemberController;
use App\Http\Controllers\Admin\CheckpointController;
use App\Http\Controllers\Admin\CredentialController;
use App\Http\Controllers\Admin\DataSourceController;
use App\Http\Controllers\Admin\MountainController;
use App\Http\Controllers\Admin\MountainPhotoManagerController;
use App\Http\Controllers\Admin\OfficialStatusController;
use App\Http\Controllers\Admin\PermitController;
use App\Http\Controllers\Admin\SystemHealthController;
use App\Http\Controllers\Admin\TrailController;
use App\Http\Controllers\Admin\TrailGeometryController;
use App\Http\Controllers\Admin\TrailSegmentController;
use App\Http\Controllers\Admin\UsabilityStudyController;
use App\Http\Controllers\Community\ConditionReportController;
use App\Http\Controllers\Community\DataErrorReportController;
use App\Http\Controllers\Community\HikeNumbersController;
use App\Http\Controllers\Community\HikerProgressController;
use App\Http\Controllers\Community\HikeSummaryController;
use App\Http\Controllers\Community\HikingHistoryController;
use App\Http\Controllers\Community\ManualHikeController;
use App\Http\Controllers\Community\PersonalTargetController;
use App\Http\Controllers\Community\TrailContributionController;
use App\Http\Controllers\Community\TrailNewsController;
use App\Http\Controllers\Curator\CuratorDeskController;
use App\Http\Controllers\Curator\CuratorStatusController;
use App\Http\Controllers\Curator\DataErrorCheckController;
use App\Http\Controllers\Curator\EvidenceController;
use App\Http\Controllers\Curator\VolcanoStatusController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DisplayPreferenceController;
use App\Http\Controllers\Goals\GoalController;
use App\Http\Controllers\HikeTrackController;
use App\Http\Controllers\MobileAppController;
use App\Http\Controllers\Moderation\ModerationQueueController;
use App\Http\Controllers\Onboarding\ProfileSetupController;
use App\Http\Controllers\Profile\AccountSecurityController;
use App\Http\Controllers\Profile\OwnedItemController;
use App\Http\Controllers\Profile\ProfileController;
use App\Http\Controllers\Profile\ProfilePhotoController;
use App\Http\Controllers\Profile\TrackDataController;
use App\Http\Controllers\ProgressiveWebAppController;
use App\Http\Controllers\PublicDataResmiController;
use App\Http\Controllers\PublicExploreController;
use App\Http\Controllers\PublicMobileAppController;
use App\Http\Controllers\PublicTrailController;
use App\Http\Controllers\Recommendations\RecommendationController;
use App\Http\Controllers\ReportPhotoController;
use App\Http\Controllers\ThemePreferenceController;
use App\Http\Controllers\Trails\ComparisonShareController;
use App\Http\Controllers\Trails\ConsiderationController;
use App\Http\Controllers\Trails\MountainFollowController;
use App\Http\Controllers\Trails\MountainPageController;
use App\Http\Controllers\Trails\MountainPhotoController;
use App\Http\Controllers\Trails\ReportThanksController;
use App\Http\Controllers\Trails\RouteComparisonController;
use App\Http\Controllers\Trails\SavedRoutesController;
use App\Http\Controllers\Trails\SavedTrailNoteController;
use App\Http\Controllers\Trails\TrailDetailController;
use App\Http\Controllers\Trails\TrailFitAssessmentController;
use App\Http\Controllers\Trails\TrailIndexController;
use App\Http\Controllers\Trips\FieldPackController;
use App\Http\Controllers\Trips\HikeModeController;
use App\Http\Controllers\Trips\PreparationController;
use App\Http\Controllers\Trips\PreparationNoteController;
use App\Http\Controllers\Trips\ReadinessController;
use App\Http\Controllers\Trips\TrackController;
use App\Http\Controllers\Trips\TripController;
use App\Http\Controllers\Trips\TripLifecycleController;
use App\Http\Controllers\Trips\TripReminderController;
use App\Http\Controllers\Trips\TripSafetyController;
use App\Http\Controllers\WelcomeController;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\Facades\Route;
use Illuminate\View\Middleware\ShareErrorsFromSession;

/*
 * Halaman depan: halaman React pertama (jalur C, 24 September 2026). Judul, ringkasan,
 * dan contoh jalur terbit dikirim sebagai prop supaya templat akar merender <title> dan
 * meta description di server sebelum React berjalan.
 */
Route::get('/', WelcomeController::class)->name('welcome');

/*
 * Pilihan tema tampilan, untuk tamu maupun pengguna masuk. Hanya menulis cookie milik
 * peramban yang mengirimnya, jadi tidak ada yang perlu diotorisasi; dibatasi laju
 * supaya tidak menjadi endpoint gratis untuk membanjiri server dengan redirect.
 */
Route::post('tema', [ThemePreferenceController::class, 'store'])
    ->middleware('throttle:60,1')
    ->name('tema.simpan');

// Preferensi Tampilan (Efek transparan, Gerak): sama dengan tema, hanya cookie milik peramban.
Route::post('tampilan', [DisplayPreferenceController::class, 'store'])
    ->middleware('throttle:60,1')
    ->name('tampilan.simpan');

/*
 * Halaman jalur publik.
 *
 * Satu-satunya bagian aplikasi ini yang terlihat oleh mesin pencari. Seluruh halaman
 * jalur berada di balik login sebelumnya, sehingga orang yang mencari nama gunung tidak
 * pernah menemukan apa pun dari sini.
 *
 * Isinya sengaja hanya keterangan yang berumur panjang: tanpa status resmi dan tanpa
 * prakiraan cuaca. Cuplikan mesin pencari berumur lebih panjang daripada isinya, dan
 * status yang benar hari ini akan tetap terbaca berhari-hari sesudah jalurnya ditutup.
 */
Route::get('jelajah', PublicExploreController::class)->name('public.explore');
Route::get('data-resmi', PublicDataResmiController::class)->name('public.data-resmi');
Route::get('aplikasi-mobile', PublicMobileAppController::class)->name('public.mobile-app');
Route::get('pendakian/{trail:slug}', [PublicTrailController::class, 'show'])->name('public.trail');
Route::get('sitemap.xml', [PublicTrailController::class, 'sitemap'])->name('public.sitemap');

/*
 * Tautan bagikan perbandingan (FR-23): dibuka tanpa akun, hanya membaca, tidak diindeks,
 * dan dibatasi laju per alamat dengan hitungannya sendiri (awalan kunci tautan-buka), jadi
 * tidak berbagi kuota dengan rute publik lain yang memakai batas yang sama. Token 32
 * karakter base64url; bentuk lain tidak pernah sampai ke controller.
 */
Route::get('b/{token}', [ComparisonShareController::class, 'show'])
    ->where('token', '[A-Za-z0-9_-]{32}')
    ->middleware('throttle:'.config('hiking.share_links.views_per_minute').',1,tautan-buka')
    ->name('shares.show');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->middleware('verified')->name('dashboard');
    Route::get('profile', [ProfileController::class, 'edit'])->name('profile');
    // Batas tulisan pribadi per kelompok: sandi dan hapus akun punya hitungan sendiri,
    // jadi menyunting profil tidak menghabiskan jatah keduanya.
    Route::patch('profile', [ProfileController::class, 'update'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,profil')->name('profile.update');
    Route::put('profile/preferensi-jelajah', [ProfileController::class, 'updateHikingPreferences'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,profil')->name('profile.hiking-preferences');
    Route::put('profile/password', [ProfileController::class, 'password'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,sandi')->name('profile.password');
    Route::post('profile/security/otp', [AccountSecurityController::class, 'sendOtp'])->middleware('throttle:5,1,keamanan-otp')->name('profile.security.otp');
    Route::put('profile/security/phone', [AccountSecurityController::class, 'updatePhone'])->middleware('throttle:10,1,keamanan-akun')->name('profile.security.phone');
    Route::post('profile/security/mfa/setup', [AccountSecurityController::class, 'beginMfaSetup'])->middleware('throttle:10,1,keamanan-mfa')->name('profile.security.mfa.setup');
    Route::post('profile/security/mfa/enable', [AccountSecurityController::class, 'enableMfa'])->middleware('throttle:10,1,keamanan-mfa')->name('profile.security.mfa.enable');
    Route::post('profile/security/mfa/disable', [AccountSecurityController::class, 'disableMfa'])->middleware('throttle:10,1,keamanan-mfa')->name('profile.security.mfa.disable');
    Route::post('profile/logout-all', [ProfileController::class, 'logoutAll'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,keluar-semua')->name('profile.logout-all');
    Route::put('profile/preference', [ProfileController::class, 'preference'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,profil')->name('profile.preference');
    Route::delete('profile', [ProfileController::class, 'destroy'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,hapus-akun')->name('profile.destroy');
    // Foto profil (W7): tanpa id pengguna di rute; berkasnya hanya untuk pemilik sesi.
    Route::get('profile/foto', [ProfilePhotoController::class, 'show'])->name('profile.photo.show');
    Route::post('profile/foto', [ProfilePhotoController::class, 'store'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,foto-profil')->name('profile.photo.store');
    Route::delete('profile/foto', [ProfilePhotoController::class, 'destroy'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,foto-profil')->name('profile.photo.destroy');
    Route::delete('profile/jejak', TrackDataController::class)->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,hapus-jejak')->name('profile.tracks.destroy');
    // Perlengkapan pribadi (W7): pemilik dari sesi, barang dari rute dan Policy.
    Route::post('profile/perlengkapan', [OwnedItemController::class, 'store'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,perlengkapan')->name('profile.items.store');
    Route::put('profile/perlengkapan/{item}', [OwnedItemController::class, 'update'])->whereNumber('item')->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,perlengkapan')->name('profile.items.update');
    Route::delete('profile/perlengkapan/{item}', [OwnedItemController::class, 'destroy'])->whereNumber('item')->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,perlengkapan')->name('profile.items.destroy');

    // Profile -> goal -> route fit -> plan -> prepare -> check -> hike -> report -> history.
    Route::get('onboarding', [ProfileSetupController::class, 'show'])->name('onboarding');
    Route::post('onboarding', [ProfileSetupController::class, 'store'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,onboarding')->name('onboarding.store');
    Route::get('goals/create', [GoalController::class, 'create'])->name('goals.create');
    Route::post('goals', [GoalController::class, 'store'])->name('goals.store');
    Route::get('recommendations/{run}', [RecommendationController::class, 'show'])->name('recommendations.show');
    Route::post('recommendations/{run}/pilih', [RecommendationController::class, 'pilih'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,pilih-rekomendasi')->name('recommendations.pilih');

    Route::get('trails', TrailIndexController::class)->name('trails.index');
    Route::get('trails/saved', SavedRoutesController::class)->name('trails.saved');
    // Id dari rute dibatasi 18 digit, bukan sekadar angka: id yang melampaui bilangan bulat
    // PHP menjadi TypeError 500 di parameter `int`, bukan 404 (T8-M5 tinjauan akhir W3).
    // Simpanan dan banding (DK-05): menghapus dari simpanan di sini; halaman banding
    // hanya membaca, jadi tidak punya aksi hapus sendiri. Dibatasi laju seperti tulisan
    // pribadi lain, dengan hitungannya sendiri supaya Urungkan tidak ikut habis (m4).
    Route::delete('trails/saved/{trail}', [ConsiderationController::class, 'destroy'])->where('trail', '[0-9]{1,18}')->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,hapus-simpanan')->name('trails.saved.remove');
    // Simpan idempoten (spec v3 bagian 6.2 dan 9.1): tombol simpan dan Urungkan sesudah
    // "Hapus dari simpanan", yang mengembalikan jalur beserta catatannya.
    Route::post('trails/saved/{trail}', [ConsiderationController::class, 'store'])->where('trail', '[0-9]{1,18}')->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,simpan-jalur')->name('trails.saved.store');
    // Tautan bagikan perbandingan (FR-23): hanya pemiliknya yang membuat dan mencabut.
    Route::post('trails/shares', [ComparisonShareController::class, 'store'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,tautan-bagikan')->name('shares.store');
    Route::delete('trails/shares/{share}', [ComparisonShareController::class, 'destroy'])->where('share', '[0-9]{1,18}')->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,tautan-bagikan')->name('shares.destroy');
    // Catatan pribadi pada jalur tersimpan (FR-22). Jalur dari rute dan pemilik dari sesi,
    // tidak pernah dari badan permintaan; dibatasi laju seperti tulisan pribadi lain.
    Route::put('trails/saved/{trail}/catatan', [SavedTrailNoteController::class, 'update'])->where('trail', '[0-9]{1,18}')->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,catatan-simpanan')->name('trails.saved.note.update');
    Route::delete('trails/saved/{trail}/catatan', [SavedTrailNoteController::class, 'destroy'])->where('trail', '[0-9]{1,18}')->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,catatan-simpanan')->name('trails.saved.note.destroy');
    Route::get('trails/compare', [RouteComparisonController::class, 'show'])->name('trails.compare');
    Route::get('trails/compare/katalog', [RouteComparisonController::class, 'katalog'])->name('trails.compare.katalog');
    Route::get('trails/{trail:slug}', TrailDetailController::class)->name('trails.show');
    // Penilaian kecocokan satu jalur (spec v3 bagian 6.5), opsional ?trip= milik pembaca.
    Route::get('trails/{trail:slug}/kecocokan', TrailFitAssessmentController::class)->name('trails.fit');

    // Aksi halaman rinci jalur. Dibatasi laju: keduanya sinyal antarpendaki, dan
    // penulisan berulang tidak menambah arti apa pun.
    Route::post('reports/{report}/thanks', [ReportThanksController::class, 'store'])->middleware('throttle:60,1')->name('reports.thanks');
    Route::post('mountains/{mountain}/follow', [MountainFollowController::class, 'store'])->middleware('throttle:60,1')->name('mountains.follow');
    // Halaman gunung (DK-44): hub jalur sebuah gunung, hanya untuk pengguna masuk.
    Route::get('mountains/{mountain:slug}', MountainPageController::class)->name('mountains.show');
    // Foto gunung berlisensi (W8, DK-37): berkasnya untuk kepala halaman gunung.
    Route::get('mountains/{mountain:slug}/foto', MountainPhotoController::class)->name('mountains.photo');
    // "Laporkan kesalahan data" (W8, ruling W8-R17): antrean cek ulang kurator, dibatasi laju per jam.
    Route::post('trails/{trail:slug}/laporkan-kesalahan', [DataErrorReportController::class, 'storeForTrail'])->middleware('throttle:'.config('hiking.rate_limits.data_error_reports_per_hour').',60,laporan-kesalahan')->name('trails.data-errors.store');
    Route::post('mountains/{mountain:slug}/laporkan-kesalahan', [DataErrorReportController::class, 'storeForMountain'])->middleware('throttle:'.config('hiking.rate_limits.data_error_reports_per_hour').',60,laporan-kesalahan')->name('mountains.data-errors.store');

    Route::get('trips', [TripController::class, 'index'])->name('trips.index');
    Route::get('trips/create', [TripController::class, 'create'])->name('trips.create');
    // Aksi tulis data pribadi dibatasi laju per pengguna; awalan kunci memberi tiap
    // kelompok aksi hitungannya sendiri (config hiking.rate_limits).
    Route::post('trips', [TripController::class, 'store'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,rencana-trip')->name('trips.store');
    Route::get('trips/{trip}', [TripController::class, 'show'])->name('trips.show');
    Route::get('trips/{trip}/edit', [TripController::class, 'edit'])->name('trips.edit');
    Route::put('trips/{trip}', [TripController::class, 'update'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,rencana-trip')->name('trips.update');
    Route::delete('trips/{trip}', [TripController::class, 'destroy'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,rencana-trip')->name('trips.destroy');
    Route::put('trips/{trip}/pengingat', [TripReminderController::class, 'update'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,pengingat-trip')->name('trips.reminders.update');
    // Siklus hidup dan daftar persiapan juga tulisan pribadi (W4-Fpre c, W4-FE, ruling W4-FG 6),
    // masing-masing dengan hitungannya sendiri. Centang butir punya batas sendiri yang lebih
    // longgar: pencentangan cepat manusia beserta Urungkan dapat melampaui 30 per menit.
    Route::post('trips/{trip}/start', [TripLifecycleController::class, 'start'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,siklus-trip')->name('trips.start');
    Route::post('trips/{trip}/complete', [TripLifecycleController::class, 'complete'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,siklus-trip')->name('trips.complete');
    Route::post('trips/{trip}/cancel', [TripLifecycleController::class, 'cancel'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,siklus-trip')->name('trips.cancel');
    Route::get('trips/{trip}/preparation', [PreparationController::class, 'show'])->name('trips.preparation');
    Route::put('trips/{trip}/preparation/{item}/catatan', PreparationNoteController::class)->whereNumber('item')->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,catatan-butir')->name('trips.preparation.note');
    Route::post('trips/{trip}/preparation/regenerate', [PreparationController::class, 'regenerate'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,persiapan-daftar')->name('trips.preparation.regenerate');
    Route::post('trips/{trip}/preparation/{item}', [PreparationController::class, 'update'])->whereNumber('item')->middleware('throttle:'.config('hiking.rate_limits.preparation_toggles_per_minute').',1,persiapan-butir')->name('trips.preparation.update');
    Route::get('trips/{trip}/readiness', [ReadinessController::class, 'show'])->name('trips.readiness');
    // W4-6g butir 2: tulisan pribadi yang sama seperti rute trip lain di atas, jadi dibatasi
    // laju yang sama dengan awalan kuncinya sendiri.
    Route::post('trips/{trip}/readiness/recompute', [ReadinessController::class, 'recompute'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,cek-kesiapan')->name('trips.readiness.recompute');
    Route::post('trips/{trip}/readiness/confirm', [ReadinessController::class, 'confirm'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,cek-kesiapan')->name('trips.readiness.confirm');
    // Tab Mendaki (IA v2): membuka pendakian yang berjalan, atau menawarkan trip yang dapat dimulai.
    Route::get('mendaki', TrackController::class)->name('track');
    Route::get('trips/{trip}/hike', [HikeModeController::class, 'show'])->name('trips.hike');
    // Aksi mode lapangan (W6): urutan pos dan waktu jeda, tanpa posisi. Dikirim antrean
    // perangkat dan aman diputar ulang, dengan hitungan mode-lapangan sendiri.
    Route::post('trips/{trip}/hike/tiba', [HikeModeController::class, 'arrive'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,mode-lapangan')->name('trips.hike.arrive');
    Route::post('trips/{trip}/hike/jeda', [HikeModeController::class, 'pause'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,mode-lapangan')->name('trips.hike.pause');
    Route::post('trips/{trip}/hike/lanjut', [HikeModeController::class, 'resume'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,mode-lapangan')->name('trips.hike.resume');
    // Alat keselamatan trip (W6, ruling W6-R4): versi cetak dan jam kembali untuk pesan rencana.
    // Menjawab 404 sampai pemilik memutus Q14 (middleware fitur).
    Route::get('trips/{trip}/cetak', [TripSafetyController::class, 'print'])->middleware('fitur:field_safety')->name('trips.print');
    Route::put('trips/{trip}/kembali', [TripSafetyController::class, 'updateReturn'])->middleware(['fitur:field_safety', 'throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,jam-kembali'])->name('trips.return.update');
    // Paket lapangan luring (W6, ruling W6-R3): manifest dan tiga bagiannya, dibaca halaman yang
    // mengunduh. Menjawab 404 sampai pemilik memutus Q10 dan Q14 (middleware fitur).
    Route::get('trips/{trip}/paket', [FieldPackController::class, 'manifest'])->middleware(['fitur:field_pack', 'throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,paket-lapangan'])->name('trips.pack');
    Route::get('trips/{trip}/paket/{bagian}', [FieldPackController::class, 'section'])->whereIn('bagian', ['lapangan', 'rencana', 'dinamis'])->middleware(['fitur:field_pack', 'throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,paket-lapangan'])->name('trips.pack.section');

    /*
     * Jejak dikirim sesudah pendakian selesai atau dibatalkan, saat ada sinyal, dari halaman
     * aplikasi biasa, bukan dari mode lapangan (ruling W6-P2). Pengirim bertanya lebih dulu
     * (GET, tanpa lokasi) apakah sesi itu boleh menerima, dan server menegakkan predikat yang
     * sama saat unggahan. Pertanyaan punya kunci batas laju sendiri, supaya tidak memakan jatah
     * unggahan dan hapus jejak (ruling W6-P2d).
     */
    Route::get('hike/{session}/track', [HikeTrackController::class, 'status'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,jejak-periksa')->name('hike.track.status');
    Route::post('hike/{session}/track', [HikeTrackController::class, 'store'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,jejak')->name('hike.track');
    Route::delete('hike/{session}/track', [HikeTrackController::class, 'destroy'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,jejak')->name('hike.track.destroy');

    Route::get('reports/create', [ConditionReportController::class, 'create'])->name('reports.create');
    Route::post('reports', [ConditionReportController::class, 'store'])->name('reports.store');
    // Ubah sebelum dimoderasi (W6, spec v3 bagian 6.13): pemilik, selama menunggu moderasi.
    Route::put('reports/{report}', [ConditionReportController::class, 'update'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,ubah-laporan')->name('reports.update');
    Route::get('reports/{report}/photo', ReportPhotoController::class)->name('reports.photo');
    Route::get('kabar', TrailNewsController::class)->name('news');
    Route::get('progres', HikerProgressController::class)->name('progress');
    // Catat pendakian di luar trip (FR-25, W7): pemilik dari sesi, catatan dari rute dan Policy.
    Route::post('progres/catatan', [ManualHikeController::class, 'store'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,catatan-pendakian')->name('progress.records.store');
    Route::put('progres/catatan/{riwayat}', [ManualHikeController::class, 'update'])->whereNumber('riwayat')->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,catatan-pendakian')->name('progress.records.update');
    Route::delete('progres/catatan/{riwayat}', [ManualHikeController::class, 'destroy'])->whereNumber('riwayat')->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,catatan-pendakian')->name('progress.records.destroy');
    // Target pribadi bulanan (FR-25, W7): satu set milik pendaki yang masuk, tanpa id.
    Route::put('progres/target', [PersonalTargetController::class, 'update'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,target-pribadi')->name('progress.targets.update');
    Route::get('history', HikingHistoryController::class)->name('history');
    Route::get('history/{trip}', HikeSummaryController::class)->name('history.summary');
    // "Ubah angka" ringkasan pendakian (W6, spec v3 bagian 6.13).
    Route::put('history/{trip}/angka', HikeNumbersController::class)->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,angka-pendakian')->name('history.numbers.update');

    // Terbuka untuk pemegang kredensial yang berlaku; controllernya menolak yang lain.
    Route::get('kontribusi', [TrailContributionController::class, 'index'])->name('contribute');
    Route::post('kontribusi/{trail}', [TrailContributionController::class, 'store'])->middleware('throttle:15,1,kontribusi')->name('contribute.store');

    /*
     * Geometri jalur dan koordinat pos dahulu terkunci di grup admin, padahal kedua
     * komponennya sudah menjaga diri dengan authorize('update', $trail) dan
     * TrailPolicy::update() sudah mengizinkan pemegang kredensial Ahli untuk kawasannya
     * (§43). Izin yang sudah diberikan karena itu tidak pernah dapat dipakai.
     *
     * Ini justru data yang paling mungkin dimiliki pemandu bersertifikat: merekalah yang
     * berjalan di jalurnya sambil membawa GPS. Penjagaannya tetap pada policy, bukan
     * pada middleware, sehingga batas per-kawasan dan masa berlaku sertifikat tetap
     * berlaku utuh.
     */
    Route::get('jalur/{trail}/geometri', [TrailGeometryController::class, 'show'])->name('trails.geometry');
    Route::post('jalur/{trail}/geometri', [TrailGeometryController::class, 'store'])->middleware('throttle:30,1,geometri')->name('trails.geometry.store');
    Route::post('jalur/{trail}/geometri/berkas', [TrailGeometryController::class, 'preview'])
        ->middleware('throttle:30,1')
        ->name('trails.geometry.preview');
    // OpenStreetMap (Overpass) adalah layanan bersama pihak lain; dibatasi laju.
    Route::post('jalur/{trail}/geometri/osm', [TrailGeometryController::class, 'search'])
        ->middleware('throttle:10,1')
        ->name('trails.geometry.search');
    Route::post('jalur/{trail}/geometri/osm/{osm}', [TrailGeometryController::class, 'choose'])
        ->whereNumber('osm')
        ->middleware('throttle:30,1,geometri')
        ->name('trails.geometry.choose');
    Route::post('jalur/{trail}/geometri/tanjakan', [TrailGeometryController::class, 'applyElevation'])->middleware('throttle:30,1,geometri')->name('trails.geometry.elevation');

    Route::get('jalur/{trail}/pos', [CheckpointController::class, 'index'])->name('trails.checkpoints');
    Route::post('jalur/{trail}/pos', [CheckpointController::class, 'store'])->middleware('throttle:30,1,pos')->name('trails.checkpoints.store');
    // scopeBindings: checkpoint harus milik jalur di URL-nya, sehingga izin atas satu
    // jalur tidak pernah menjadi izin atas checkpoint jalur lain.
    Route::scopeBindings()->middleware('throttle:30,1,pos')->group(function () {
        Route::put('jalur/{trail}/pos/{checkpoint}', [CheckpointController::class, 'update'])->name('trails.checkpoints.update');
        Route::post('jalur/{trail}/pos/{checkpoint}/pindah', [CheckpointController::class, 'move'])->name('trails.checkpoints.move');
        Route::delete('jalur/{trail}/pos/{checkpoint}', [CheckpointController::class, 'destroy'])->name('trails.checkpoints.destroy');
    });

    Route::get('jalur/{trail}/segmen', [TrailSegmentController::class, 'index'])->name('trails.segments');
    Route::post('jalur/{trail}/segmen', [TrailSegmentController::class, 'store'])->middleware('throttle:30,1,segmen')->name('trails.segments.store');
    Route::scopeBindings()->middleware('throttle:30,1,segmen')->group(function () {
        Route::put('jalur/{trail}/segmen/{segment}', [TrailSegmentController::class, 'update'])->name('trails.segments.update');
        Route::post('jalur/{trail}/segmen/{segment}/pindah', [TrailSegmentController::class, 'move'])->name('trails.segments.move');
        Route::delete('jalur/{trail}/segmen/{segment}', [TrailSegmentController::class, 'destroy'])->name('trails.segments.destroy');
    });

    /*
     * Meja kurator data resmi (W8, spec v3 bagian 10.7). Tanpa middleware peran, karena admin
     * lolos middleware role apa pun padahal kurator terpisah dari admin; setiap aksi dijaga
     * OfficialStatusPolicy (keanggotaan aktif dan yurisdiksi).
     */
    Route::get('kurator/status/{status}/bukti', [EvidenceController::class, 'show'])->whereNumber('status')->name('curator.evidence.show');
    Route::get('kurator', [CuratorDeskController::class, 'index'])->name('curator.desk');
    Route::get('kurator/status/baru', [CuratorStatusController::class, 'create'])->name('curator.statuses.create');
    Route::get('kurator/status/{status}', [CuratorStatusController::class, 'show'])->whereNumber('status')->name('curator.statuses.show');
    Route::get('kurator/status/{status}/ubah', [CuratorStatusController::class, 'edit'])->whereNumber('status')->name('curator.statuses.edit');
    Route::get('kurator/gunung-api/baru', [VolcanoStatusController::class, 'create'])->name('curator.volcano.create');
    // Tulisan meja kurator dibatasi laju dengan hitungannya sendiri (meja-kurator).
    Route::middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,meja-kurator')->group(function () {
        Route::post('kurator/status', [CuratorStatusController::class, 'store'])->name('curator.statuses.store');
        Route::put('kurator/status/{status}', [CuratorStatusController::class, 'update'])->whereNumber('status')->name('curator.statuses.update');
        Route::delete('kurator/status/{status}', [CuratorStatusController::class, 'destroy'])->whereNumber('status')->name('curator.statuses.destroy');
        Route::post('kurator/status/{status}/kirim', [CuratorStatusController::class, 'submit'])->whereNumber('status')->name('curator.statuses.submit');
        Route::post('kurator/status/{status}/verifikasi', [CuratorStatusController::class, 'verify'])->whereNumber('status')->name('curator.statuses.verify');
        Route::post('kurator/status/{status}/persoalkan', [CuratorStatusController::class, 'dispute'])->whereNumber('status')->name('curator.statuses.dispute');
        Route::post('kurator/status/{status}/tinjau', [CuratorStatusController::class, 'review'])->whereNumber('status')->name('curator.statuses.review');
        Route::post('kurator/laporan/{laporan}/dicek', DataErrorCheckController::class)->whereNumber('laporan')->name('curator.data-errors.check');
        Route::post('kurator/gunung-api', [VolcanoStatusController::class, 'store'])->name('curator.volcano.store');
    });
});

Route::middleware(['auth', 'role:moderator'])->prefix('moderation')->name('moderation.')->group(function () {
    Route::get('/', [ModerationQueueController::class, 'index'])->name('queue');
    Route::post('reports/{report}', [ModerationQueueController::class, 'act'])->middleware('throttle:60,1,moderasi')->name('act');
});

Route::middleware(['auth', 'role:admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('mountains', [MountainController::class, 'index'])->name('mountains');
    Route::get('mountains/{mountain}/foto', [MountainPhotoManagerController::class, 'edit'])->name('mountains.photo');
    Route::get('trails', [TrailController::class, 'index'])->name('trails');
    Route::get('sources', [DataSourceController::class, 'index'])->name('sources');
    Route::get('official-statuses', [OfficialStatusController::class, 'index'])->name('statuses');
    Route::get('permits', [PermitController::class, 'index'])->name('permits');
    Route::get('authorities', [AuthorityController::class, 'index'])->name('authorities');
    Route::get('credentials', [CredentialController::class, 'index'])->name('credentials');
    Route::get('audit-logs', AuditLogController::class)->name('audit');
    Route::get('analytics', AnalyticsController::class)->name('analytics');
    Route::get('usability', [UsabilityStudyController::class, 'index'])->name('usability');
    Route::get('health', SystemHealthController::class)->name('health');

    Route::middleware('throttle:60,1,admin')->group(function () {
        Route::post('mountains', [MountainController::class, 'store'])->name('mountains.store');
        Route::put('mountains/{mountain}', [MountainController::class, 'update'])->name('mountains.update');
        Route::post('mountains/{mountain}/arsip', [MountainController::class, 'toggleArchive'])->name('mountains.archive');
        Route::post('mountains/{mountain}/foto', [MountainPhotoManagerController::class, 'store'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,foto-gunung')->name('mountains.photo.store');
        Route::delete('mountains/{mountain}/foto', [MountainPhotoManagerController::class, 'destroy'])->middleware('throttle:'.config('hiking.rate_limits.personal_writes_per_minute').',1,foto-gunung')->name('mountains.photo.destroy');
        Route::post('trails', [TrailController::class, 'store'])->name('trails.store');
        Route::put('trails/{trail}', [TrailController::class, 'update'])->name('trails.update');
        Route::post('trails/{trail}/publikasi', [TrailController::class, 'togglePublish'])->name('trails.publish');
        Route::post('trails/{trail}/arsip', [TrailController::class, 'toggleArchive'])->name('trails.archive');
        Route::post('sources', [DataSourceController::class, 'store'])->name('sources.store');
        Route::put('sources/{source}', [DataSourceController::class, 'update'])->name('sources.update');
        Route::post('sources/{source}/verifikasi', [DataSourceController::class, 'verify'])->name('sources.verify');
        Route::post('sources/{source}/perdebatkan', [DataSourceController::class, 'dispute'])->name('sources.dispute');
        Route::post('permits', [PermitController::class, 'store'])->name('permits.store');
        Route::put('permits/{permit}', [PermitController::class, 'update'])->name('permits.update');
        Route::delete('permits/{permit}', [PermitController::class, 'destroy'])->name('permits.destroy');
        Route::post('authorities', [AuthorityController::class, 'store'])->name('authorities.store');
        Route::put('authorities/{authority}', [AuthorityController::class, 'update'])->name('authorities.update');
        // Anggota meja kurator (W8, ruling W8-R7): badan dari rute; keanggotaan harus milik badan di URL.
        Route::post('authorities/{authority}/anggota', [AuthorityMemberController::class, 'store'])->name('authorities.members.store');
        Route::delete('authorities/{authority}/anggota/{member}', [AuthorityMemberController::class, 'destroy'])->scopeBindings()->name('authorities.members.destroy');
        Route::post('credentials/{credential}/{keputusan}', [CredentialController::class, 'keputusan'])
            ->whereIn('keputusan', CredentialController::keputusanTersedia())
            ->name('credentials.decide');
        Route::post('usability', [UsabilityStudyController::class, 'store'])->name('usability.store');
    });
});

require __DIR__.'/auth.php';

/*
 * PWA (§106). Manifest dan service worker lewat route karena isinya mengikuti hash
 * build, bukan berkas statis yang harus ditulis ulang setiap deploy.
 *
 * Ketiganya diambil peramban dan service worker di latar, jadi berjalan tanpa sesi (ruling
 * FF-4): dengan sesi, satu pemeriksaan pembaruan /sw.js di antara POST dan GET sesudah
 * redirect sudah menghapus flash 'status'. Yang dilepas hanya middleware grup web yang
 * membutuhkan sesi; SecurityHeaders dan HandleInertiaRequests tetap berjalan
 * (PwaRoutesWithoutSessionTest).
 */
$tanpaSesi = [StartSession::class, ShareErrorsFromSession::class, PreventRequestForgery::class];

// Aplikasi Mobile PWA terpisah (`/mobile/*`) yang memakai API `/api/v1/mobile/*` yang sama dengan aplikasi Native Expo.
Route::get('mobile', [MobileAppController::class, 'show'])->defaults('tab', 'beranda')->name('mobile.home');
Route::get('mobile/jelajah', [MobileAppController::class, 'show'])->defaults('tab', 'jelajah')->name('mobile.explore');
Route::get('mobile/jalur/{slug}', [MobileAppController::class, 'show'])->defaults('tab', 'jelajah')->name('mobile.trail');
Route::get('mobile/mendaki', [MobileAppController::class, 'show'])->defaults('tab', 'mendaki')->name('mobile.hike');
Route::get('mobile/darurat', [MobileAppController::class, 'show'])->defaults('tab', 'darurat')->name('mobile.emergency');
Route::get('mobile/profil', [MobileAppController::class, 'show'])->defaults('tab', 'profil')->name('mobile.profile');

Route::get('robots.txt', [PublicTrailController::class, 'robots'])->withoutMiddleware($tanpaSesi)->name('public.robots');
Route::get('manifest.webmanifest', [ProgressiveWebAppController::class, 'manifest'])->withoutMiddleware($tanpaSesi)->name('pwa.manifest');
Route::get('mobile/manifest.webmanifest', [ProgressiveWebAppController::class, 'mobileManifest'])->withoutMiddleware($tanpaSesi)->name('pwa.mobile-manifest');
Route::get('sw.js', [ProgressiveWebAppController::class, 'serviceWorker'])->withoutMiddleware($tanpaSesi)->name('pwa.sw');
Route::view('offline', 'offline')->withoutMiddleware($tanpaSesi)->name('pwa.offline');

/*
 * Pameran primitif desain (ruling W1-R5): hanya di APP_ENV=local, tidak pernah di staging
 * atau produksi, dan tidak masuk sitemap. Isinya di routes/dev.php.
 */
if (app()->environment('local')) {
    require __DIR__.'/dev.php';
}

<?php

use App\Http\Controllers\Api\Mobile\MobileAuthController;
use App\Http\Controllers\Api\Mobile\MobileHikeController;
use App\Http\Controllers\Api\Mobile\MobileTrailController;
use App\Http\Controllers\CheckpointController;
use App\Http\Controllers\CronController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\MountainController;
use App\Http\Controllers\TrailController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class)->middleware('throttle:30,1')->name('api.health');

/*
 * API baca publik dari PR #1 tim (feature/db-migration), dipertahankan di atas skema kanonik.
 * Hanya data terbit (R-022), dibatasi laju per alamat (CLAUDE.md bagian 4), tanpa tulis.
 */
Route::middleware('throttle:60,1')->name('api.')->group(function () {
    Route::get('/mountains', [MountainController::class, 'index'])->name('mountains.index');
    Route::get('/mountains/{id}', [MountainController::class, 'show'])->whereNumber('id')->name('mountains.show');

    Route::get('/trails', [TrailController::class, 'index'])->name('trails.index');
    Route::get('/trails/{id}', [TrailController::class, 'show'])->whereNumber('id')->name('trails.show');

    Route::get('/checkpoints', [CheckpointController::class, 'index'])->name('checkpoints.index');
});

/*
 * API pendamping Mobile v1: melayani Aplikasi Mobile PWA (`/mobile/*`) dan Aplikasi Native
 * Expo React Native (`mobile/`) di atas satu backend Laravel & satu basis data yang sama.
 */
Route::prefix('v1/mobile')->name('api.mobile.')->group(function () {
    Route::post('/auth/login', [MobileAuthController::class, 'login'])
        ->middleware('throttle:20,1')
        ->name('auth.login');

    Route::post('/auth/register', [MobileAuthController::class, 'register'])
        ->middleware('throttle:6,1,mobile-daftar')
        ->name('auth.register');

    Route::post('/auth/google', [MobileAuthController::class, 'google'])
        ->middleware('throttle:20,1,mobile-google')
        ->name('auth.google');

    Route::post('/auth/demo', [MobileAuthController::class, 'demo'])
        ->middleware('throttle:20,1')
        ->name('auth.demo');

    Route::get('/weather/{trail:slug}', [MobileTrailController::class, 'weather'])
        ->middleware('throttle:30,1')
        ->missing(fn () => response()->json(['message' => 'Jalur yang diminta tidak ditemukan atau belum terbit.'], 404))
        ->name('weather');

    Route::middleware(['auth.mobile', 'throttle:90,1'])->group(function () {
        Route::get('/me', [MobileAuthController::class, 'me'])->name('me');
        Route::post('/auth/logout', [MobileAuthController::class, 'logout'])->name('auth.logout');
        Route::post('/auth/logout-all', [MobileAuthController::class, 'logoutAll'])->name('auth.logout-all');
        Route::post('/devices/sync', [MobileAuthController::class, 'syncDevice'])->name('devices.sync');

        Route::get('/dashboard', [MobileHikeController::class, 'dashboard'])->name('dashboard');
        Route::get('/trails', [MobileTrailController::class, 'index'])->name('trails.index');
        Route::get('/trails/{trail:slug}', [MobileTrailController::class, 'show'])
            ->missing(fn () => response()->json(['message' => 'Jalur yang diminta tidak ditemukan atau belum terbit.'], 404))
            ->name('trails.show');

        Route::get('/trips', [MobileHikeController::class, 'trips'])->name('trips.index');
        Route::post('/trips', [MobileHikeController::class, 'storeTrip'])->name('trips.store');
        Route::post('/trips/{trip}/preparation/{item}/toggle', [MobileHikeController::class, 'togglePreparationItem'])
            ->whereNumber('item')
            ->name('trips.preparation.toggle');
        Route::post('/trips/{trip}/start', [MobileHikeController::class, 'start'])->name('trips.start');
        Route::post('/trips/{trip}/checkpoints/arrive', [MobileHikeController::class, 'arriveCheckpoint'])->name('trips.checkpoints.arrive');
        Route::post('/trips/{trip}/pause', [MobileHikeController::class, 'pause'])->name('trips.pause');
        Route::post('/trips/{trip}/resume', [MobileHikeController::class, 'resume'])->name('trips.resume');
        Route::post('/trips/{trip}/track', [MobileHikeController::class, 'storeTrack'])->name('trips.track');
        Route::post('/trips/{trip}/finish', [MobileHikeController::class, 'finish'])->name('trips.finish');
        Route::get('/trips/{trip}/offline-pack', [MobileHikeController::class, 'offlinePack'])->name('trips.offline-pack');
    });
});

/*
 * Pemicu tugas terjadwal untuk Vercel Cron (DK-12, PRD §154 K24): di Vercel tidak ada proses schedule:work,
 * jadi vercel.json memanggil rute ini dengan header Authorization: Bearer CRON_SECRET. Rahasianya diperiksa
 * CronController sebelum apa pun; batas lajunya kecil karena pemanggil sahnya hanya beberapa kali sehari.
 */
Route::get('/cron/{tugas}', CronController::class)->middleware('throttle:10,1')->name('api.cron');

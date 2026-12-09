<?php

use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\ConfirmablePasswordController;
use App\Http\Controllers\Auth\EmailVerificationNotificationController;
use App\Http\Controllers\Auth\EmailVerificationPromptController;
use App\Http\Controllers\Auth\GoogleAuthController;
use App\Http\Controllers\Auth\MfaChallengeController;
use App\Http\Controllers\Auth\NewPasswordController;
use App\Http\Controllers\Auth\PasswordResetLinkController;
use App\Http\Controllers\Auth\PreviewDemoLoginController;
use App\Http\Controllers\Auth\RegisteredUserController;
use App\Http\Controllers\Auth\VerifyEmailController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function () {
    Route::get('register', [RegisteredUserController::class, 'create'])->name('register');
    // Dibatasi per alamat dengan kunci sendiri supaya tidak dipakai membuat akun massal.
    Route::post('register', [RegisteredUserController::class, 'store'])->middleware('throttle:6,1,daftar')->name('register.store');

    Route::get('login', [AuthenticatedSessionController::class, 'create'])->name('login');
    Route::post('login', [AuthenticatedSessionController::class, 'store'])->name('login.store');
    Route::get('two-factor-challenge', [MfaChallengeController::class, 'show'])->name('mfa.challenge');
    Route::post('two-factor-challenge', [MfaChallengeController::class, 'verify'])->middleware('throttle:5,1,mfa-login')->name('mfa.verify');
    Route::post('two-factor-challenge/resend', [MfaChallengeController::class, 'resend'])->middleware('throttle:3,1,mfa-resend')->name('mfa.resend');
    Route::post('pratinjau/masuk-demo', PreviewDemoLoginController::class)->middleware('throttle:20,1,pratinjau-demo')->name('preview.demo-login');

    // Google OAuth 2.0 Authorization Code + PKCE dan jembatan Firebase Identity Toolkit (Web & Mobile PWA).
    Route::get('auth/google/redirect', [GoogleAuthController::class, 'redirect'])
        ->middleware('throttle:20,1,google-oauth')
        ->name('auth.google.redirect');
    Route::get('auth/google/callback', [GoogleAuthController::class, 'callback'])
        ->middleware('throttle:20,1,google-oauth')
        ->name('auth.google.callback');
    Route::get('auth/google/bridge', [GoogleAuthController::class, 'bridge'])
        ->middleware('throttle:30,1,google-oauth')
        ->name('auth.google.bridge');
    Route::post('auth/google/firebase-callback', [GoogleAuthController::class, 'firebaseCallback'])
        ->middleware('throttle:20,1,google-oauth')
        ->name('auth.google.firebase-callback');

    Route::get('forgot-password', [PasswordResetLinkController::class, 'create'])->name('password.request');
    // Broker sandi membatasi per email; batas per alamat ini mencegah membanjiri banyak email.
    Route::post('forgot-password', [PasswordResetLinkController::class, 'store'])->middleware('throttle:6,1,minta-atur-sandi')->name('password.email');

    Route::get('reset-password/{token}', [NewPasswordController::class, 'create'])->name('password.reset');
    Route::post('reset-password', [NewPasswordController::class, 'store'])->middleware('throttle:6,1,atur-sandi')->name('password.store');
});

Route::middleware('auth')->group(function () {
    // Lewat POST biasa supaya CSRF dan invalidasi sesi berjalan di server.
    Route::post('logout', [AuthenticatedSessionController::class, 'destroy'])->name('logout');

    Route::get('verify-email', EmailVerificationPromptController::class)
        ->name('verification.notice');

    Route::get('verify-email/{id}/{hash}', VerifyEmailController::class)
        ->middleware(['signed', 'throttle:6,1'])
        ->name('verification.verify');

    // Setiap kirim ulang adalah satu email keluar; dibatasi supaya tombolnya tidak
    // dapat dipakai membanjiri kotak masuk siapa pun.
    Route::post('email/verification-notification', [EmailVerificationNotificationController::class, 'store'])
        ->middleware('throttle:6,1')
        ->name('verification.send');

    Route::get('confirm-password', [ConfirmablePasswordController::class, 'show'])->name('password.confirm');
    // Dibatasi seperti masuk: konfirmasi sandi adalah pintu ke tindakan sensitif, dan
    // tanpa batas ia menjadi tempat menebak sandi bagi sesi yang tertinggal terbuka.
    Route::post('confirm-password', [ConfirmablePasswordController::class, 'store'])
        ->middleware('throttle:6,1')
        ->name('password.confirm.store');
});

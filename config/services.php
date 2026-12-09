<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    // Vercel Cron mengirim nilai ini sebagai header "Authorization: Bearer <CRON_SECRET>" (DK-12). Kosong berarti
    // rute /api/cron menolak semua panggilan; nilainya hanya ada di pengaturan platform, tidak pernah di repo.
    'cron' => [
        'secret' => env('CRON_SECRET'),
    ],

    // Google OAuth 2.0 / OIDC untuk Masuk & Daftar Web + Mobile PWA + Expo Native.
    // Nilai rahasia hanya tinggal di variabel lingkungan (.env / Vercel), tidak pernah di repo (R-019).
    'google' => [
        'client_id' => env('GOOGLE_CLIENT_ID'),
        'client_secret' => env('GOOGLE_CLIENT_SECRET'),
        'redirect' => env('GOOGLE_REDIRECT_URI'),
        'mobile_client_ids' => array_values(array_filter(array_map(
            'trim',
            explode(',', (string) env('GOOGLE_MOBILE_CLIENT_IDS', ''))
        ))),
        // Jalur jembatan Firebase Identity Toolkit (verifikasi RS256 JWKS server-side, tanpa SDK/CSP eksternal).
        'firebase_project_id' => env('GOOGLE_FIREBASE_PROJECT_ID'),
        'firebase_auth_bridge_url' => env('GOOGLE_FIREBASE_AUTH_BRIDGE_URL'),
    ],

];

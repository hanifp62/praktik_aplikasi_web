<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Application Name
    |--------------------------------------------------------------------------
    |
    | This value is the name of your application, which will be used when the
    | framework needs to place the application's name in a notification or
    | other UI elements where an application name needs to be displayed.
    |
    */

    /*
     * Nama merek: Memount, ditetapkan pemilik 24 September 2026 ("tetapkan Memount
     * sebagai nama brand app web ini"). Ini satu-satunya tempat nama produk hidup;
     * wordmark, judul halaman, manifest PWA, kartu sosial, dan email membacanya dari sini.
     * Riset yang mendasarinya: docs/riset/2026-09-23-konsolidasi/riset-nama-mendaki-memount.md.
     */
    'name' => env('APP_NAME', 'Memount'),

    /*
    |--------------------------------------------------------------------------
    | Application Environment
    |--------------------------------------------------------------------------
    |
    | This value determines the "environment" your application is currently
    | running in. This may determine how you prefer to configure various
    | services the application utilizes. Set this in your ".env" file.
    |
    */

    'env' => env('APP_ENV', 'production'),

    /*
    |--------------------------------------------------------------------------
    | Mode Data Contoh
    |--------------------------------------------------------------------------
    |
    | Benar hanya ketika aplikasi lokal menyajikan data contoh database/demo.sqlite
    | (DK-35). Setiap layout memasang lencana "Data contoh" dari nilai ini supaya data
    | contoh tidak pernah terbaca sebagai data sungguhan. Bawaannya false.
    |
    */

    'demo' => (bool) env('APP_DEMO', false),

    /*
     * Penanda eksplisit lingkungan pratinjau platform (Vercel Preview).
     * Container docker/start.sh selalu memaksa APP_ENV=production demi keamanan;
     * penanda ini memungkinkan bootstrap SQLite efemeral /tmp/*.sqlite bekerja
     * khusus pada deployment preview tanpa pernah aktif di produksi nyata.
     */
    'vercel_env' => env('VERCEL_ENV'),
    'preview_demo' => (bool) env('MEMOUNT_PREVIEW_DEMO', false),

    /*
    |--------------------------------------------------------------------------
    | Proxy tepercaya
    |--------------------------------------------------------------------------
    |
    | Di belakang proxy platform (Vercel) nilainya '*', supaya skema https, host, dan IP pengguna dari
    | X-Forwarded-* dipakai; image produksi memberinya bawaan itu (docker/start.sh). Kosong di lokal
    | dan test, jadi header itu diabaikan. Dibaca lewat config, bukan env() di bootstrap/app.php:
    | sesudah config:cache berkas .env tidak dimuat lagi, jadi env() di luar config tidak andal.
    |
    */

    'trusted_proxies' => env('TRUSTED_PROXIES'),

    /*
    |--------------------------------------------------------------------------
    | Application Debug Mode
    |--------------------------------------------------------------------------
    |
    | When your application is in debug mode, detailed error messages with
    | stack traces will be shown on every error that occurs within your
    | application. If disabled, a simple generic error page is shown.
    |
    */

    'debug' => (bool) env('APP_DEBUG', false),

    /*
    |--------------------------------------------------------------------------
    | Application URL
    |--------------------------------------------------------------------------
    |
    | This URL is used by the console to properly generate URLs when using
    | the Artisan command line tool. You should set this to the root of
    | the application so that it's available within Artisan commands.
    |
    */

    'url' => env('APP_URL', 'http://localhost'),

    /*
    |--------------------------------------------------------------------------
    | Application Timezone
    |--------------------------------------------------------------------------
    |
    | Here you may specify the default timezone for your application, which
    | will be used by the PHP date and date-time functions. The timezone
    | is set to "UTC" by default as it is suitable for most use cases.
    |
    */

    'timezone' => 'UTC',

    /*
    |--------------------------------------------------------------------------
    | Application Locale Configuration
    |--------------------------------------------------------------------------
    |
    | The application locale determines the default locale that will be used
    | by Laravel's translation / localization methods. This option can be
    | set to any locale for which you plan to have translation strings.
    |
    */

    'locale' => env('APP_LOCALE', 'id'),

    'fallback_locale' => env('APP_FALLBACK_LOCALE', 'id'),

    'faker_locale' => env('APP_FAKER_LOCALE', 'en_US'),

    /*
    |--------------------------------------------------------------------------
    | Encryption Key
    |--------------------------------------------------------------------------
    |
    | This key is utilized by Laravel's encryption services and should be set
    | to a random, 32 character string to ensure that all encrypted values
    | are secure. You should do this prior to deploying the application.
    |
    */

    'cipher' => 'AES-256-CBC',

    'key' => env('APP_KEY'),

    'previous_keys' => [
        ...array_filter(
            explode(',', (string) env('APP_PREVIOUS_KEYS', ''))
        ),
    ],

    /*
    |--------------------------------------------------------------------------
    | Maintenance Mode Driver
    |--------------------------------------------------------------------------
    |
    | These configuration options determine the driver used to determine and
    | manage Laravel's "maintenance mode" status. The "cache" driver will
    | allow maintenance mode to be controlled across multiple machines.
    |
    | Supported drivers: "file", "cache", "array"
    |
    */

    'maintenance' => [
        'driver' => env('APP_MAINTENANCE_DRIVER', 'file'),
        'store' => env('APP_MAINTENANCE_STORE', 'database'),
    ],

];

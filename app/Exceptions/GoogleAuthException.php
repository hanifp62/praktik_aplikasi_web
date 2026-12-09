<?php

namespace App\Exceptions;

use RuntimeException;

/**
 * Kesalahan terkendali pada alur Google OAuth 2.0 / verifikasi ID Token OIDC.
 *
 * Pesan pengecualian disiapkan untuk ditampilkan langsung ke pengguna tanpa membocorkan
 * kredensial, secret, atau rincian internal server.
 */
class GoogleAuthException extends RuntimeException {}

<!DOCTYPE html>
<html lang="id" {!! \App\Support\ThemePreference::htmlAttribute(request()) !!}>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <meta name="referrer" content="no-referrer">
    <title>Menyelesaikan masuk Google · Memount</title>
    <style>
        :root {
            color-scheme: light dark;
            --bg: #f8f9f7;
            --card: #ffffff;
            --border: #dde3df;
            --text: #161d19;
            --muted: #56605a;
            --brand: #234f32;
            --on-brand: #ffffff;
        }
        @media (prefers-color-scheme: dark) {
            :root:not([data-theme="light"]) {
                --bg: #0f1311;
                --card: #181e1b;
                --border: #2c3a31;
                --text: #f3f5f3;
                --muted: #b7bfb9;
                --brand: #8fd3a0;
                --on-brand: #0f2418;
            }
        }
        [data-theme="dark"] {
            --bg: #0f1311;
            --card: #181e1b;
            --border: #2c3a31;
            --text: #f3f5f3;
            --muted: #b7bfb9;
            --brand: #8fd3a0;
            --on-brand: #0f2418;
        }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            min-height: 100dvh;
            display: grid;
            place-items: center;
            padding: 24px;
            background: var(--bg);
            color: var(--text);
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        main {
            width: 100%;
            max-width: 400px;
            background: var(--card);
            border: 1px solid var(--border);
            border-radius: 20px;
            padding: 28px 24px;
            text-align: center;
        }
        h1 { margin: 0 0 8px; font-size: 18px; font-weight: 700; }
        p { margin: 0; font-size: 14px; line-height: 1.5; color: var(--muted); }
        .btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            min-height: 44px;
            margin-top: 18px;
            padding: 0 20px;
            border-radius: 999px;
            background: var(--brand);
            color: var(--on-brand);
            font-size: 14px;
            font-weight: 700;
            text-decoration: none;
        }
    </style>
</head>
<body>
    <main>
        <h1 id="bridge-heading">Menyelesaikan autentikasi Google</h1>
        <p id="bridge-message">Memverifikasi akun Google Anda dan menyiapkan sesi Memount.</p>
        <a id="bridge-back" class="btn" href="{{ route('login', absolute: false) }}" hidden>Kembali ke halaman masuk</a>

        <form id="google-bridge-form" method="POST" action="{{ route('auth.google.firebase-callback', absolute: false) }}" hidden>
            @csrf
            <input type="hidden" name="id_token" id="bridge-id-token" value="">
            <input type="hidden" name="state" id="bridge-state" value="">
            <input type="hidden" name="error" id="bridge-error" value="">
        </form>
    </main>

    <script>
        (function () {
            var rawHash = window.location.hash ? window.location.hash.slice(1) : '';
            if (rawHash) {
                window.history.replaceState(null, '', '{{ route('auth.google.bridge', absolute: false) }}');
            }

            var params = new URLSearchParams(rawHash);
            var idToken = params.get('id_token') || '';
            var state = params.get('state') || '';
            var error = params.get('error') || '';

            if (!idToken && !error) {
                document.getElementById('bridge-heading').textContent = 'Sesi autentikasi Google tidak ditemukan';
                document.getElementById('bridge-message').textContent = 'Silakan mulai ulang proses masuk dari halaman masuk Memount.';
                document.getElementById('bridge-back').hidden = false;
                return;
            }

            document.getElementById('bridge-id-token').value = idToken;
            document.getElementById('bridge-state').value = state;
            document.getElementById('bridge-error').value = error;
            document.getElementById('google-bridge-form').submit();
        })();
    </script>
</body>
</html>

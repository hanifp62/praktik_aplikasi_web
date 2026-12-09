# Memount

**Platform perencanaan, kecocokan jalur (Route Fit), cuaca BMKG, dan kesiapan pendakian gunung Indonesia.**

Memount membantu pendaki memilih jalur gunung yang sesuai dengan pengalaman nyata, memahami alasan kecocokannya tanpa skor persen semu, menyusun rencana dan daftar persiapan kritis, memeriksa status resmi balai serta prakiraan cuaca BMKG terbaru, merekam jejak luring di lapangan, lalu meninjau progres diri sendiri.

[![CI Test](https://github.com/hanifp62/praktik_aplikasi_web/actions/workflows/test.yml/badge.svg)](https://github.com/hanifp62/praktik_aplikasi_web/actions/workflows/test.yml)
[![CI Security](https://github.com/hanifp62/praktik_aplikasi_web/actions/workflows/security.yml/badge.svg)](https://github.com/hanifp62/praktik_aplikasi_web/actions/workflows/security.yml)
[![Lisensi: MIT](https://img.shields.io/badge/Lisensi-MIT-1b5e20?style=flat-square)](LICENSE)
[![Laravel 13 & PHP 8.5](https://img.shields.io/badge/Laravel_13-PHP_8.5-2e7d32?style=flat-square)](#stack-teknologi)
[![React 19 & Inertia 3](https://img.shields.io/badge/React_19-Inertia_3-00695c?style=flat-square)](#stack-teknologi)
[![Aplikasi Live](https://img.shields.io/badge/Live_App-memount--zeta.vercel.app-0d47a1?style=flat-square)](https://memount-zeta.vercel.app)

> [!TIP]
> **Ingin langsung mencoba tanpa memasang apa pun?** Buka aplikasi produksi Memount di [**https://memount-zeta.vercel.app**](https://memount-zeta.vercel.app) untuk menjelajahi **23 gunung dan 27 jalur Indonesia** di 10 provinsi lengkap dengan peta satelit/topografi, grafik profil elevasi, penilaian Route Fit, dan prakiraan cuaca wilayah BMKG.

## Mulai Cepat (< 2 menit)

Prasyarat: PHP 8.5, Composer 2, Node.js 22+, dan Docker Desktop (atau PostgreSQL 16+ dengan PostGIS).

```sh
git clone https://github.com/hanifp62/praktik_aplikasi_web.git memount && cd memount
composer install && npm ci
cp .env.example .env && php artisan key:generate && npm run build
docker compose up -d postgres && composer lokal
php artisan serve
```

Buka `http://127.0.0.1:8000` di peramban Anda. Lihat [Panduan Pemasangan Lengkap & Windows](#panduan-teknis-lengkap) bila menjalankan di PowerShell atau tanpa Docker.

## Tampilan Aplikasi

| 1. Beranda & Pencarian Jalur (Mode Gelap AAA) | 2. Jelajah & Peta Satelit 27 Jalur Indonesia |
|---|---|
| <img src="docs/screenshots/01-beranda-utama.jpg" alt="Halaman Beranda Memount dengan pencarian jalur cepat" width="460"> | <img src="docs/screenshots/02-jelajah-peta.jpg" alt="Halaman Jelajah dan Peta Satelit MapLibre 27 jalur Indonesia" width="460"> |

| 3. Detail Jalur, Pos Resmi & Profil Elevasi (Mode Terang) | 4. Tampilan Responsif Ponsel (390 px) |
|---|---|
| <img src="docs/screenshots/03-detail-jalur-elevasi.jpg" alt="Halaman detail Jalur Cisurupan Gunung Papandayan beserta grafik profil elevasi" width="460"> | <img src="docs/screenshots/04-tampilan-mobile.jpg" alt="Tampilan seluler halaman Jelajah jalur Memount" width="260"> |

## Alur Kerja Memount

```mermaid
flowchart LR
    A["1. Profil & Preferensi"] --> B["2. Jelajah & Peta 27 Jalur"]
    B --> C["3. Route Fit & Bandingkan"]
    C --> D["4. Rencana & Persiapan"]
    D --> E["5. Cek Kesiapan & BMKG"]
    E --> F["6. Mendaki, Lapor & Progres"]
```

## Mengapa Memount?

Pembeda utama Memount adalah **model kepercayaan data** untuk pendakian gunung Indonesia:

| Tantangan Pendaki | Pendekatan di Memount |
|---|---|
| **Rekomendasi tanpa konteks pengalaman** | **Route Fit** menilai setiap jalur terhadap riwayat dan profil Anda ke dalam 3 label tegas (`Cocok`, `Perlu persiapan`, `Kurang cocok`) tanpa skor persen semu. |
| **Kabar resmi dan rumor sering tercampur** | Status resmi pengelola balai selalu dipisahkan dari laporan kondisi komunitas; data yang belum terverifikasi dinyatakan jujur sebagai `"Belum diketahui"`, tidak pernah ditebak. |
| **Cuaca & elevasi sulit dibaca utuh** | 27 jalur terbit di 10 provinsi membawa geometri PostGIS, grafik SVG profil elevasi, pos resmi, dan prakiraan wilayah BMKG berstempel waktu. |
| **Sulit membandingkan beberapa opsi jalur** | Halaman **Bandingkan** menyandingkan 2 sampai 3 jalur secara netral (jarak, tanjakan, durasi, pos, air, teknis, status) tanpa peringkat artifisial. |
| **Sinyal lemah di gunung** | Mode lapangan PWA menyimpan rute dan catatan jejak di IndexedDB perangkat, ditambah proyek pendamping seluler di [`mobile/`](mobile/README.md). |
| **Keamanan akun rentan diambil alih** | Perubahan email, nomor HP, kata sandi, dan Verifikasi 2 Langkah (MFA) mewajibkan konfirmasi sandi lama atau OTP 6 digit ke email, plus autentikasi Google OAuth. |

## Stack Teknologi

| Lapisan | Teknologi |
|---|---|
| Backend | Laravel 13, PHP 8.5, PostgreSQL 16+ & PostGIS 3.4 (produksi di Supabase) |
| Frontend Web | React 19, Inertia 3, TypeScript 5.9, Tailwind CSS 4.3 (CSS-first tokens), Vite 8 |
| Peta & Luring | MapLibre GL 6.14 (Satelit & Topografi), PWA Service Worker + IndexedDB |
| Pendamping Mobile | Expo / React Native di [`mobile/`](mobile/README.md) |
| Kualitas & Keamanan | PHPUnit 12 (Unit, Feature, PostGIS Spatial), Laravel Pint, GitHub Actions CI & Security Audit |

Keputusan arsitektur rinci tersedia di [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Peta Repositori & Dokumentasi

| Folder / Berkas | Peran |
|---|---|
| `app/` | Controller Inertia/API, FormRequest, Policy, Resource, Service domain (Route Fit, BMKG, kesiapan, audit), Model & Enum |
| `resources/js/` | Halaman React (`pages/`), komponen domain (`components/`), layout (`layouts/`), dan token desain (`resources/css/app.css`) |
| `database/` | Migrasi skema kanonis + PostGIS, seeder 23 gunung / 27 jalur, dan [`database/README.md`](database/README.md) |
| `tests/` | Suite Unit, Feature, Spatial (PostGIS), keamanan (`SecretsNotInRepoTest`), aksesibilitas, dan higiene repo |
| `mobile/` | Aplikasi pendamping mobile GPS (Expo) beserta [`mobile/README.md`](mobile/README.md) |
| `.github/` | CI (`test.yml`, `security.yml`, `deploy.yml`, `migrate-supabase.yml`), Dependabot, CODEOWNERS, templat isu & PR |
| `docs/` | Indeks lengkap di [`docs/README.md`](docs/README.md): PRD, arsitektur, kesepakatan tim, audit, riset, dan seluruh dokumen praktikum |

### Dokumen Utama & Praktikum Tim

| Dokumen | Isi |
|---|---|
| [`docs/PRD.md`](docs/PRD.md) | Sumber kebenaran produk, aturan bisnis BR-01 sampai BR-16, dan log keputusan |
| [`DESIGN.md`](DESIGN.md) | Arah sistem desain, kontras WCAG AAA Terang/Gelap, dan aturan R-015 sampai R-017 |
| [`docs/AGENTS.md`](docs/AGENTS.md) | Kesepakatan kerja tim, alur riset, definisi selesai, dan urutan wewenang skill |
| [`docs/RUNBOOK-OPERASI.md`](docs/RUNBOOK-OPERASI.md) | Runbook insiden operasional BMKG, penjadwal Vercel Cron, dan paritas PostgreSQL |
| [`docs/job-2/`](docs/job-2/) & [`docs/job-3/`](docs/job-3/) | Dokumen praktikum Job 2 (Problem Vision, Persona, Backlog) dan Job 3 (Scope, Sitemap, Flow, Prototype) |
| [`docs/Pertemuan04/`](docs/Pertemuan04/) – [`docs/Pertemuan06/`](docs/Pertemuan06/) | Dokumen praktikum Pertemuan 04 (Design Tokens), Pertemuan 05 (Data Model & CRUD), dan Pertemuan 06 (Autentikasi & Matriks Akses) |
| [`CHANGELOG.md`](CHANGELOG.md) | Catatan versi dan pembaruan fitur |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) & [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) | Panduan kontribusi, standar pengujian, dan kode etik |
| [`SECURITY.md`](SECURITY.md) | Kebijakan pelaporan kerentanan privat dan perlindungan rahasia |

## Panduan Teknis Lengkap

<details>
<summary><b>Buka Panduan Lengkap (Windows PowerShell, PostgreSQL Lokal, Pengujian, CI/CD, & Deploy Vercel)</b></summary>

### Pemasangan di Windows PowerShell

```powershell
git clone https://github.com/hanifp62/praktik_aplikasi_web.git memount; Set-Location memount
composer install
npm ci
Copy-Item .env.example .env
php artisan key:generate
npm run build
docker compose up -d postgres
composer lokal
php artisan serve
```

**Catatan Windows:** aktifkan ekstensi `pdo_pgsql`, `pdo_sqlite`, `mbstring`, `gd`, `exif`, dan `fileinfo` di `php.ini`. Untuk panggilan HTTPS keluar (seperti BMKG), isi `curl.cainfo` dan `openssl.cafile` di `php.ini` dengan jalur `ca-bundle.crt` (tersedia di Git for Windows pada `mingw64/etc/ssl/certs/ca-bundle.crt`).

### Opsi Basis Data Lokal Lainnya

- **PostgreSQL 16+ terpasang langsung:** buat basis data `hiking`, aktifkan `CREATE EXTENSION IF NOT EXISTS postgis`, lalu jalankan `php artisan migrate && php artisan db:seed && composer lokal`.
- **Inspeksi cepat tanpa PostgreSQL/Docker:** jalankan `composer inspeksi:data` lalu `composer inspeksi` (memakai `database/demo.sqlite`; peta tampil tanpa garis rute PostGIS).
- **Mode pengembangan paralel:** jalankan `composer run dev` untuk menyalakan peladen PHP, antrean, log, dan Vite secara bersamaan.
- **Jangan arahkan `.env` lokal ke Supabase produksi** tanpa izin pemilik produk (`CLAUDE.md` R-019).

### Perintah Harian & Pengujian

```sh
php artisan test --compact --testsuite=Unit,Feature   # suite utama (SQLite in-memory)
php artisan test --compact --filter=NamaTest          # satu berkas/metode test
npm run types                                         # pemeriksaan tipe TypeScript
vendor/bin/pint --test                                # cek gaya kode PHP
npm run build                                         # bangun aset produksi
```

Untuk menjalankan suite spasial PostGIS:

```sh
docker compose up -d postgis
SPATIAL_TEST_DSN="pgsql://hiking:hiking@127.0.0.1:54329/hiking_test" php artisan test --testsuite=Spatial
```

Rincian kontainer uji ada di [`CONTRIBUTING.md`](CONTRIBUTING.md).

### Pipeline CI/CD & Keamanan Otomatis

- `.github/workflows/test.yml`: build aset Vite + Wayfinder, cek tipe TypeScript, Pint, Unit, Feature, Spatial di PostGIS 16-3.4, serta uji asap kontainer Docker produksi terhadap PostGIS.
- `.github/workflows/security.yml`: `composer audit --locked`, `npm audit --audit-level=high`, dan pemindai rahasia `SecretsNotInRepoTest` pada setiap push, PR, dan jadwal mingguan Senin.
- `.github/workflows/migrate-supabase.yml`: pratinjau dan penerapan migrasi skema kanonis ke Supabase secara manual lewat `workflow_dispatch`.
- `.github/workflows/deploy.yml`: verifikasi kandidat rilis manual dan pengunggahan artefak build.
- `.github/dependabot.yml`: pembaruan keamanan (security-only sesuai R-020) untuk Composer, npm (`/` dan `/mobile`), Docker, dan GitHub Actions tanpa membanjiri daftar pull request.

### Deploy Produksi di Vercel + Supabase

Situs produksi berjalan di Vercel (`sin1`) sebagai *container-backed Vercel Function* dari [`Dockerfile`](Dockerfile) dan [`vercel.json`](vercel.json), terhubung ke PostgreSQL + PostGIS di Supabase:

- `docker/start.sh` memaksa `APP_ENV=production` dan `APP_DEBUG=false`, mengalihkan log ke `stderr`, serta menyetel `TRUSTED_PROXIES=*`.
- Migrasi tidak dijalankan saat start kontainer; jalankan `.github/workflows/migrate-supabase.yml` dari cabang kerja sebelum merge ke `main`.
- Tugas terjadwal berjalan melalui Vercel Cron ke `/api/cron/{tugas}` dengan rahasia `CRON_SECRET`.
- Foto laporan komunitas disimpan di Supabase Storage (bucket privat, batas unggahan formulir 4 MB sesuai batas payload Vercel Hobby 4,5 MB).

Blok variabel lingkungan produksi Vercel (rata kiri tanpa spasi awal agar siap tempel ke dashboard Vercel):

```
APP_NAME=Memount
APP_ENV=production
APP_DEBUG=false
APP_DEMO=false
APP_URL=https://memount-zeta.vercel.app
APP_KEY=
DB_CONNECTION=pgsql
DB_URL=
SESSION_DRIVER=database
SESSION_SECURE_COOKIE=true
CACHE_STORE=database
QUEUE_CONNECTION=sync
MAIL_MAILER=log
BROADCAST_CONNECTION=null
LOG_CHANNEL=stderr
LOG_LEVEL=info
TRUSTED_PROXIES=*
FILESYSTEM_DISK=local
REPORT_PHOTOS_DISK=supabase
SUPABASE_STORAGE_ENDPOINT=
SUPABASE_STORAGE_REGION=ap-southeast-1
SUPABASE_STORAGE_BUCKET=
SUPABASE_STORAGE_KEY=
SUPABASE_STORAGE_SECRET=
DEVICE_KEY_SECRET=
CRON_SECRET=
PENJADWAL_HANYA_HARIAN=true
FIELD_PACK_ENABLED=true
FIELD_SAFETY_ENABLED=true
```

### Aturan Kanonis & Untuk Agen AI

Aturan domain lengkap berada di [`.claude/rules/mountain-core.md`](.claude/rules/mountain-core.md) (R-001 sampai R-014, R-022) dan [`DESIGN.md`](DESIGN.md) (R-015 sampai R-017). Agen AI memulai sesi dari [`CLAUDE.md`](CLAUDE.md), lalu [`HANDOVER.md`](HANDOVER.md) bagian 0, lalu [`docs/AGENTS.md`](docs/AGENTS.md). Jangan menjalankan `npx ngodingpakeai plan get` di root repo karena menulis salinan PRD di root yang ditolak `PrdReferenceIntegrityTest`.

</details>

## Keamanan & Privasi

- `.env` tidak pernah dilacak git dan kredensial tidak pernah ditulis ke kode, skrip, dokumen, atau log.
- Pelaporan kerentanan dilakukan secara privat melalui tab **Security > Advisories > Report a vulnerability** sesuai [`SECURITY.md`](SECURITY.md).
- Kebijakan data pribadi, retensi, dan penghapusan akun tercantum di [`docs/KEBIJAKAN-DATA-PRIBADI.md`](docs/KEBIJAKAN-DATA-PRIBADI.md).

## Lisensi

**Memount** dirilis di bawah lisensi **MIT** (lihat [`LICENSE`](LICENSE)). Daftar atribusi font, ikon, dan karya pihak ketiga tersedia di [`docs/lisensi-pihak-ketiga.md`](docs/lisensi-pihak-ketiga.md).

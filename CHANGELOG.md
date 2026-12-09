# Catatan Rilis (Changelog)

Riwayat perubahan utama **Memount** mengikuti prinsip [Keep a Changelog](https://keepachangelog.com/id/1.1.0/).

## [Belum dirilis]

### Kebersihan Repositori, Dokumentasi & Keamanan

- Penataan ulang repositori mengikuti praktik terbaik repositori sumber terbuka modern: pembaruan `README.md` dengan galeri tangkapan layar produksi (`docs/screenshots/`), diagram alur Mermaid, ringkasan fitur, dan panduan teknis terlipat.
- Penambahan berkas standar komunitas dan tata kelola: `LICENSE` (MIT), `CHANGELOG.md`, `CODE_OF_CONDUCT.md`, `.github/dependabot.yml`, dan `.github/CODEOWNERS`.
- Pembersihan 148 tangkapan layar gelombang pengembangan lama (`docs/desain/tangkapan/`) serta 5 berkas sisa hook IDE lokal, tanpa menyentuh seluruh dokumen praktikum `docs/job-2/` sampai `docs/Pertemuan06/`.
- Penguatan pemindai rahasia `SecretsNotInRepoTest` untuk menangkap token PAT GitHub, kunci AWS, kunci API Google/Firebase, kunci privat PEM, dan token `sk_live_`, serta penguatan aturan `.gitignore` dan `.dockerignore`.

## [1.1.0] - 2026-12-10

### Audit HCI, UI/UX, Katalog Nasional & Perbandingan Multi-Jalur

- **Tombol visual jelas di seluruh alur**: seluruh tautan aksi polos (seperti `Ubah rencana`, stepper `Jalur | Rencana | Persiapan | Cek`, `Simpan hasil cek ini`, `Ganti`, dan tombol aksi Tab Keamanan) ditingkatkan menjadi tombol berbingkai/berlatar dengan kontras WCAG AAA di Mode Terang dan Gelap AAA (PR #11).
- **Preferensi daerah & gunung tujuan selaras**: pemilihan provinsi, gunung tujuan, dan kawasan minat otomatis tersinkron dan langsung memprioritaskan rekomendasi di Beranda serta Jelajah & peta.
- **Pengganti tema ringkas**: kontrol mode warna di Profil diringkas menjadi satu baris pil segmen `Terang | Gelap AAA | Sistem`, serta perbaikan status aktif tab `Bandingkan` pada rute `/trips/*`.
- **Katalog 23 gunung / 27 jalur di 10 provinsi Indonesia**: perluasan katalog mencakup seluruh 8 kawasan Indonesia dengan 100% geometri PostGIS, 100% grafik SVG profil elevasi, 100% pos resmi, dan 100% kode cuaca ADM4 BMKG terverifikasi.
- **Perbandingan 2 sampai 3 jalur berdampingan**: halaman `/trails/compare` kini memuat pemilih katalog dengan pencarian dan filter provinsi serta tombol cepat `Banding` di halaman Jelajah.
- **SEO teknis & responsivitas mobile**: penambahan canonical, Open Graph, Twitter Card, JSON-LD `WebSite`, `noindex` untuk rute privat, pembaruan `sitemap.xml` (31 URL), dan perbaikan label tombol `Daftar | Peta` pada layar ponsel 390 px (PR #12).

## [1.0.0] - 2026-12-09

### Rilis Produksi Awal (Web & Pendamping Mobile)

- **Penyatuan alur Jelajah & Peta**: filter `Semua`, `Tektok`, dan `Camping` bekerja penuh di publik dan terautentikasi; kartu jalur dan panel pratinjau peta interaktif MapLibre (Satelit dan Topografi) aktif penuh tanpa label contoh.
- **Keamanan akun berlapis**: konfirmasi kata sandi lama atau OTP 6 digit ke email serta Verifikasi 2 Langkah (MFA) wajib untuk perubahan email, nomor HP, dan kata sandi, dilengkapi autentikasi Google OAuth (PR #10).
- **Platform inti Memount (Gelombang W0 sampai W9)**: profil pendaki, penilaian kecocokan jalur (Route Fit tanpa skor persen), perencanaan trip, daftar persiapan kritis, cek kesiapan dengan cuaca BMKG dan status resmi balai, mode mendaki luring (PWA + IndexedDB), laporan kondisi komunitas bermoderasi, progres diri, dan konsol pengelola.
- **Produksi Cloud**: deployment container FrankenPHP di Vercel (`sin1`) terhubung ke PostgreSQL + PostGIS di Supabase dengan Row-Level Security (RLS) dan Vercel Cron harian.

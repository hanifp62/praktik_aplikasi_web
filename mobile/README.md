# Memount Mobile (Expo React Native + TypeScript)

Aplikasi native Android dan iOS terpisah yang terhubung langsung ke backend Laravel 13 Memount melalui API stateless Bearer `/api/v1/mobile/*`.

## Fitur yang Tersinkron ke Web Desktop

1. **Autentikasi Bearer Stateless** (`POST /api/v1/mobile/auth/login` dan `POST /api/v1/mobile/auth/demo`) tersimpan dengan `expo-secure-store`.
2. **Beranda & Daftar Persiapan Kritis**: menyinkronkan checklist kritis dan mengunduh paket luring (`GET /api/v1/mobile/trips/{trip}/offline-pack`) langsung ke basis data akun yang sama.
3. **Jelajah & Peta Satelit / Topografi**: memakai tile Esri World Imagery dan OpenTopoMap serta geometri jalur GeoJSON yang sama dengan Web Desktop.
4. **Cuaca BMKG Live**: mengambil prakiraan cuaca resmi BMKG per kode wilayah ADM4 (`GET /api/v1/mobile/weather/{slug}`).
5. **Pelacakan GPS Lapangan**: memakai `expo-location`, merekam jejak koordinat (`POST /api/v1/mobile/trips/{trip}/track`), menandai pos tiba, jeda/lanjut, dan menyinkronkan hasil akhir (`POST /api/v1/mobile/trips/{trip}/finish`) langsung ke `Riwayat & progres` di Web Desktop.
6. **Kartu Darurat SOS 112 / 115** dan **Mode Gelap AAA 7:1** dengan palet dan logo emas di atas hijau rimba identik dengan prototipe Figma.

## Cara Menjalankan

```bash
cd mobile
npm install
# Opsional: arahkan ke server Laravel lokal (bawaan mengarah ke pratinjau Vercel)
# EXPO_PUBLIC_API_URL=http://192.168.1.10:8000 npx expo start
npx expo start
```

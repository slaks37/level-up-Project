# Level Up — Amazfit (Zepp OS) Companion App

Starter Zepp OS 3.0+ mini-app untuk menampilkan pengingat komitmen harian, refleksi 7 dimensi, dan latihan Ride to Thrive langsung di smartwatch **Amazfit** (Balance, GTR, GTS, T-Rex, Active).

## Cara Pairing dengan Level Up
1. Buka aplikasi web Level Up → menu **Lainnya → Komitmen & Jam**.
2. Klik **Buat Token Zepp OS** untuk mendapatkan token pairing pribadi (`lu_zepp_...`) serta URL feed backend.
3. Simpan `levelup_api_base` dan `levelup_pair_token` pada pengaturan App-Side di Zepp CLI / Zepp App.
4. Jalankan preview atau build dengan Zepp CLI (`zeus dev` / `zeus build`).

## Endpoint Backend yang Digunakan
- `GET /v1/wearables/reminders/feed` (Header `Authorization: Bearer lu_zepp_...`) — mengambil daftar pengingat aktif & jam hening.
- `POST /v1/wearables/amazfit/ack` — menandai komitmen selesai langsung dari jam tangan dan menyinkronkannya ke Firestore.

## Dukungan Brand Lain
- **Garmin (Connect IQ)** dan **Apple Watch (watchOS)**: pengingat komitmen saat ini sudah otomatis muncul melalui mirroring notifikasi PWA ponsel; pengembangan app native dan integrasi biometrik sedang dipelajari.

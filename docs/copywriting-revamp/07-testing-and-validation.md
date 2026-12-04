# Pengujian dan validasi

Pengujian dilakukan di checkout implementasi dengan data sintetis pada Firebase Emulator dan Chromium. Status PASS di bawah merujuk pada pemeriksaan yang disebutkan.

| Pemeriksaan | Status | Bukti |
| --- | --- | --- |
| Baseline cabang Gym | PASS | TypeScript, 37 tes Vitest, build frontend dan Express, serta 3 tes API. |
| TypeScript, unit test, dan build setelah perubahan | PASS | `npm run typecheck`, 39 tes Vitest, `npm run build:all`, dan 3 tes API Express. Build masih memperingatkan ukuran chunk Firebase. |
| Beranda, navigasi, bahasa, dan akses fitur | PASS | Chrome 1440 px dan 390 px. Bahasa ID/EN, tautan cara kerja, kalkulator contoh, aktivitas demo yang berpindah ke progres, modal kemitraan, FAQ, dan lebar dokumen. Unit test mencakup label akses sesuai peluncuran serta kecocokan tujuh dimensi. |
| Registrasi dan profil | PASS | Akun emulasi mendaftar lewat email. Kesalahan konfirmasi sandi, pilihan persona dan profesi, profil, serta tujuan dipastikan lewat UI. Sesi baru membaca profil yang disimpan. |
| Aktivitas, Dream Map, XP, koin, dan streak | PASS | Dua persona membuat dan menyelesaikan aktivitas, menyimpan rekap, dan membuka Peta Impian. Suite unit mencakup parsing aktivitas, distribusi XP/koin, streak, dan kompatibilitas profil lama. |
| Gym dan aturan akses workout | PASS | Suite emulator memeriksa isolasi data, penulisan dan koreksi record. Browser menguji rencana, set, timer, reload, penyimpanan offline lalu sinkronisasi, edit dan hapus fixture, serta navigasi lama. |
| Privasi, konteks dan instruksi Agnes | PASS | Suite unit dan API memakai provider tiruan. Pemeriksaan mencakup masking PII, filter jurnal dan kesehatan, bahasa instruksi, batas klaim, serta akses V2. |
| PWA | PARTIAL | Chromium mendaftarkan service worker dalam mode pengembangan. Manifest memuat merek dan start URL. Build menghasilkan service worker produksi. Instalasi pada ponsel fisik dan pembaruan dari versi produksi lama belum diuji. |
| Lint | NOT TESTED | Repositori tidak menyediakan perintah lint. `git diff --check` dijalankan untuk whitespace. |
| Dampak pengalaman dan respons produksi | NOT TESTED | Pemahaman nyata, motivasi, kualitas renungan longitudinal, kualitas keluaran provider Agnes live, Google OAuth, pengiriman email nyata, penyimpanan bukti lewat UI mentor, dan perangkat fisik perlu pengujian tersendiri. |

## Tujuh skenario pemain

| Persona | Jalur yang diperiksa |
| --- | --- |
| Pelajar | CTA pelajar, pesan sandi yang tidak cocok, registrasi, pengisian tujuan belajar, langkah pertama, serta simpan rekap. |
| Profesional sibuk | CTA English, registrasi, tujuan sprint, Peta Impian, tambah dan selesaikan aktivitas, refleksi. |
| Pemula olahraga | CTA pemula, registrasi, tujuan jalan kaki, Peta Impian, dan daftar harian. |
| Wirausaha | CTA English, registrasi, tujuan validasi produk, Peta Impian, dan daftar aktivitas. Perhitungan contoh harga diuji pada pratinjau. |
| Kembali setelah jeda | Masuk ulang dari konteks Chromium baru, baca profil yang sama, dan tampilkan pesan streak berakhir dari fixture yang eksplisit. |
| Energi rendah | CTA istirahat, registrasi, tujuan pemulihan, catat tidur empat jam dan pilihan lelah, lalu lihat pesan tentang ruang untuk beristirahat. |
| Dampak sosial | CTA komunitas dalam English, registrasi, tujuan memahami kebutuhan warga, Peta Impian, dan daftar aktivitas. |

Skenario otomatis menunjukkan bahwa jalur teknis dan teks yang ditargetkan dapat ditemukan. Reaksi pengguna perlu diukur dalam sesi riset langsung.

## Menjalankan ulang

```sh
npm run typecheck
npm test
npm run build:all
npm --prefix server test
firebase emulators:exec --only auth,firestore --project demo-levelup-gym \
  'node scripts/test-growth-copy-browser.mjs && npm run test:gym:rules && npm run test:gym:browser'
```

Set `GYM_BROWSER_PATH` jika Chromium lokal tidak terdeteksi. Gunakan `COPY_EVIDENCE_DIR` untuk screenshot beranda dan aplikasi. Uji Gym memakai `GYM_EVIDENCE_DIR`. Kedua skrip browser mensyaratkan emulator demo.

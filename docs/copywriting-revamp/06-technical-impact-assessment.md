# Dampak teknis

## Implementasi

- Perubahan frontend disusun di atas cabang Gym `feature/gym-physical-development-system` karena pratinjau, nama, dan uji Gym mengacu pada fitur tersebut. Bandingkan cabang implementasi dengan cabang Gym untuk melihat perubahan copywriting saja.
- Beranda menyatukan narasi lama ke dalam 12 bagian. Posisi jangkar publik, CTA, preset profesi, video, tautan resmi, event analytics, dan simulasi kalkulator tetap tersedia. Pratinjau aktivitas memakai contoh dalam memori, dengan kalkulator Business Studio memakai rumus engine yang sudah digunakan aplikasi. Beranda menyatakan bahwa akses V2 mengikuti peluncuran, karena konfigurasi akses hanya tersedia sesudah masuk.
- Perubahan i18n menggunakan kunci dan komponen yang sudah dipakai. Atribut bahasa dokumen mengikuti bahasa yang tersimpan dan bahasa yang dipilih.
- Umpan balik penyimpanan rekap memeriksa keberhasilan penulisan lokal atau konfirmasi Cloud. Status profil masih mengikuti penyimpanan profil yang terpisah. Pengiriman bukti menunggu konfirmasi Cloud sebelum menampilkan status terkirim. Jika gagal, formulir tetap terbuka agar isian bisa dikirim ulang.
- Agnes V1 tetap menggunakan jumlah langkah, bentuk JSON, dan validator yang sama. Prompt server V2 dan panduan lokal diperbarui tanpa mengubah rute, filter privasi, model akses fitur, atau efek yang diizinkan.
- Rumus EXP, koin, streak, level, pemulihan, dan kebugaran tetap berada di engine yang sama. Judul tugas dari template profesi dan pengenal langkah yang ikut dipakai untuk pencocokan tetap kompatibel. Tidak ada migrasi schema, perubahan aturan akses, atau tindakan pada data produksi.

## Usulan perubahan perilaku yang memerlukan scope tersendiri

| Masalah | Usulan dan modul | Risiko migrasi dan kompatibilitas | Pengujian sebelum rilis |
| --- | --- | --- | --- |
| Preset alokasi waktu dimulai dari 90 menit. | Dukung target ringan 5 sampai 30 menit dengan meninjau `computeDailyDurationBreakdown`, rencana awal, dan Study/Work/Gym. | Simpan nilai profil lama. Pengguna bisa memilih durasi baru secara eksplisit. | Uji penjumlahan waktu, target minimum per aktivitas, jalur tanpa latihan, penulisan profil, dan pembacaan profil lama. |
| Catatan keterampilan lama menggabungkan entri awal, rutin, dan manual. | Tinjau apakah sumber praktik perlu medan eksplisit untuk membuat filter mandiri dan terverifikasi. | Riwayat lama perlu status sumber yang netral. Verifikasi mentor tetap dari bukti dan asesmen. | Uji profil lama, bukti ditolak dan disetujui, entri baru, dan filter. |
| Copy beranda diperbarui, namun template profesi dan tugas tersimpan masih dapat memuat nama campuran. | Lokalisasi tampilan template dengan kunci presentasi terpisah. | Judul langkah ikut mencocokkan tugas historis. Perlu alias atau kunci stabil sebelum menyunting data lama. | Uji judul di kedua bahasa, langkah lama, tugas yang sudah selesai, dan perubahan bahasa saat sesi berjalan. |
| Penyimpanan terpisah untuk rekap dan profil memungkinkan salah satu sinkronisasi tertunda. | Evaluasi penyimpanan transaksional jika rilis memerlukan satu konfirmasi untuk keduanya. | Penulisan ulang bisa memengaruhi bonus rekap dan data lama. | Uji retry, offline, dua perangkat, idempotensi rekap, dan rollback parsial. |

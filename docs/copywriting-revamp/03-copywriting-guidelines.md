# Standar copywriting

| Konteks | Bahasa Indonesia | English |
| --- | --- | --- |
| Perencanaan pribadi | Perjalanan pertumbuhanmu | Growth Journey |
| Kegiatan sehari-hari | Langkah Hari Ini | Daily Quest |
| Rutinitas | Kebiasaanku | My Habits |
| Perkembangan | Progresku | My Growth |
| Praktik | Keterampilan yang kamu latih | Skills you are practicing |
| Tujuan | Peta Impian | Dream Map |
| Aktivitas fisik | Gym & Kesehatan | Gym & Wellness |
| Catatan pribadi | Jurnalku | My Journal |
| Kumpulan karya | Portofolioku | My Portfolio |
| Pencapaian | Pencapaian | Accomplishments |
| Poin yang dapat ditukar | Growth Coins | Growth Coins |
| Hadiah | Hadiah untuk Diriku | Rewards |
| Asisten | Agnes AI | Agnes AI |
| Pengembangan usaha | Business Studio | Business Studio |

Gunakan kamus bilingual di `src/data/i18n.ts` untuk istilah berulang, `src/data/publicGrowthCopy.ts` untuk konten publik, dan `src/data/journeyCopy.ts` untuk pemilihan pesan aktivitas. Teks yang dipakai ulang sebagai pengenal internal perlu dimigrasikan secara terpisah. Pertahankan nama hadiah dan satuan koin dari konfigurasi admin saat tampil di transaksi.

- Heading ditulis dengan sentence case. Huruf kapital boleh dipakai untuk singkatan, eyebrow, dan label permainan yang perlu dipindai.
- Tombol menyebut tindakannya. Contoh “Simpan progres”, “Tinjau langkah”, dan “Kirim bukti untuk ditinjau”.
- Bahasa Indonesia gunakan “kamu”, “menit”, “tersimpan”, dan kata kerja sehari-hari. English gunakan kalimat langsung dengan “you”. Jaga kedua varian tetap natural dan jangan menerjemahkan nama merek.
- Buat keadaan kosong memberi satu pilihan realistis. Gunakan “Pilih satu langkah kecil” ketika belum ada aktivitas. Saat semua langkah di peta dicentang, ajak meninjau hasilnya.
- Konfirmasi penyimpanan perlu hasil dari perangkat atau server. Pesan unggah, sinkronisasi, atau login menyebut keadaan yang terkonfirmasi dan tindakan selanjutnya. Detail provider ditampilkan di kanal diagnostik yang sesuai.
- Gangguan streak perlu dibedakan dari riwayat yang memang kosong. EXP, koin, dan level dipakai untuk menjelaskan progres di aplikasi. Praktik, karya, asesmen, dan verifikasi mentor memiliki status tersendiri.
- Keselamatan olahraga memakai instruksi jelas, seperti “Hentikan gerakan yang memicu nyeri”. Catatan kesehatan menunjukkan sumber datanya. Pengali, STR, dan rank diberi konteks permainan. Jangan menyatakan kecakapan, diagnosis, dan pencapaian finansial dari skor pengguna.
- Hormati pilihan dalam refleksi dan ajakan berdampak. Berikan cara untuk menunda atau melewati masukan yang opsional. Langkah dengan tenggat tetap menampilkan tanggal dan konteks pekerjaan.
- Gunakan label aksesibilitas untuk ikon, status yang dapat dibaca pembaca layar, fokus keyboard yang terlihat, dan tombol jeda pada teks berotasi.

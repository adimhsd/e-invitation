# e-invitation

Platform undangan digital multi-acara responsif (mobile-first) untuk membuat, menyesuaikan, mempublikasikan, dan membagikan undangan digital berbagai jenis acara (Pernikahan, Khitanan, Tasyakuran, Halal Bihalal, Ulang Tahun, Aqiqah, Pengajian, Reuni, Seminar, Gathering, Rapat, dan Acara Bebas).

## Persiapan Lokal

1. Salin berkas konfigurasi contoh lalu lengkapi nilainya sesuai proyek Firebase Anda:

   ```bash
   cp firebase-applet-config.example.json firebase-applet-config.json
   ```

2. Pasang dependensi:

   ```bash
   bun install
   ```

3. Jalankan build produksi dan server:

   ```bash
   bun run build
   bun run start
   ```

4. Untuk mode pengembangan frontend:

   ```bash
   bun run dev
   ```

5. Validasi aturan keamanan database:

   ```bash
   bun run lint:rules
   ```

## Catatan Keamanan

- Jangan pernah melakukan commit pada `firebase-applet-config.json` (sudah dikecualikan di `.gitignore`).
- Gunakan `firebase-applet-config.example.json` sebagai referensi struktur konfigurasi.

## Fitur Utama

- **Multi-Kategori Acara**: 12 kategori dengan formulir dinamis dan susunan bagian fleksibel.
- **Template & Kustomisasi**: 8 identitas template (Minimalist, Elegant, Floral, Modern, Islamic, Traditional, Luxury, Casual) dengan pengaturan warna, font, background, ornamen, animasi, musik opsional, dan foto.
- **Halaman Publik & Open Graph**: URL unik per undangan (`/:slug`), personalisasi nama tamu (`?to=` & `?code=`), hitung mundur, petunjuk lokasi, galeri lightbox, dan preview rapi saat dibagikan ke WhatsApp.
- **RSVP & Buku Tamu**: Konfirmasi kehadiran, ekspor CSV, ucapan/doa dengan opsi moderasi dan aktif/nonaktif.
- **Daftar Tamu**: Tambah manual atau impor CSV, kode unik per tamu, tautan personal, dan tombol bagikan WhatsApp otomatis.
- **Dashboard Admin**: Statistik platform, manajemen status pengguna, kategori & template, pengaturan umum, dan log aktivitas.

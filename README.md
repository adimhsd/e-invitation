# e-invitation

[![License: MIT](https://img.shields.io/badge/License-MIT-e95420.svg)](LICENSE)
[![React 19](https://img.shields.io/badge/React-19-61dafb.svg?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Express](https://img.shields.io/badge/Express-4.21-333333.svg?logo=express&logoColor=white)](https://expressjs.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-ffca28.svg?logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Live Demo](https://img.shields.io/badge/Live%20Demo-e--invitation.cloud.run-26a269.svg)](https://e-invitation.cloud.run)

Platform undangan digital multi-acara responsif (*mobile-first*) dan *open source* untuk membuat, menyesuaikan, mempublikasikan, dan membagikan undangan digital berbagai jenis acara — mulai dari Pernikahan, Khitanan, Tasyakuran, Halal Bihalal, Ulang Tahun, Aqiqah, Pengajian, Reuni, Seminar, Gathering, Rapat, hingga Acara Bebas.

## Tangkapan Layar

### Halaman Beranda & Contoh Undangan
Menampilkan landing page responsif dengan katalog 12 kategori acara, demo template siap pakai, dukungan mode terang/gelap, dan tombol instalasi PWA.

![Halaman Beranda e-invitation](docs/screenshots/beranda.jpg)

### Editor Undangan & Live Preview
Panel editor terpadu dengan 5 tab (**Info Acara**, **Desain**, **Foto & Galeri**, **Susunan**, **Publikasi**) yang terhubung langsung dengan **Live Preview** real-time, pengelolaan tamu, RSVP, serta tombol bagikan.

![Editor Undangan dan Live Preview e-invitation](docs/screenshots/editor-live-preview.jpg)

## Fitur Utama

- **12 Kategori Acara**: Pernikahan, Khitanan, Tasyakuran, Halal Bihalal, Ulang Tahun, Aqiqah, Pengajian, Reuni, Seminar, Gathering, Rapat, dan Acara Bebas dengan formulir dinamis sesuai jenis acara.
- **8 Identitas Template & Kustomisasi Penuh**: Pilihan template (*Minimalist, Elegant, Floral, Modern, Islamic, Traditional, Luxury, Casual*) lengkap dengan pengaturan palet warna, tipografi (6 font pairing), mode background, ornamen SVG, animasi, susunan/visibilitas bagian (*section*), dan unggah foto terkompresi otomatis.
- **Pustaka Musik Latar Terkurasi**: Pemilih musik siap pakai dengan fitur pencarian, pengurutan otomatis berdasarkan kategori acara, dan tombol *preview* langsung yang bersumber dari repositori [`e-invitation-music`](https://github.com/adimhsd/e-invitation-music), plus opsi URL `.mp3`/`.m4a`/`.ogg` kustom lengkap dengan uji putar audio.
- **Halaman Publik & Open Graph WhatsApp**: URL unik per undangan (`/:slug`), personalisasi nama tamu (`?to=` & `?code=`), hitung mundur, petunjuk Google Maps, galeri *lightbox*, serta meta tag Open Graph SSR (`og:title`, `og:description`, `og:image`, `og:image:type`, `og:image:width`, `og:image:height`) dengan optimasi foto utama ke format **JPEG** agar thumbnail tampil rapi saat dibagikan ke WhatsApp & media sosial.
- **RSVP & Buku Tamu**: Konfirmasi kehadiran tamu (*Hadir / Belum Pasti / Tidak Hadir*), hitung total kehadiran, ekspor CSV, ucapan/doa dengan opsi moderasi dan aktif/nonaktif buku tamu.
- **Daftar Tamu Personal & WhatsApp Share**: Tambah manual atau impor CSV (maks. 150 baris per impor), kode unik CSPRNG per tamu, tautan personal, QR Code otomatis, dan tombol kirim via WhatsApp dengan template pesan yang dapat dikustomisasi.
- **Installable PWA**: Mendukung *manifest*, *service worker* (v2 dengan cache aman), dan halaman *offline* sehingga aplikasi dapat diinstal di perangkat seluler maupun desktop.
- **Dashboard Admin (`/admin`)**: Ringkasan statistik platform, manajemen pengguna (aktifkan/nonaktifkan & kelola hak admin), moderasi seluruh undangan (arsipkan/pulihkan/hapus permanen dengan alasan wajib), manajemen template & kategori aktif, pengaturan umum platform, dan log aktivitas (*audit log*) permanen.

## Teknologi yang Digunakan

- **Frontend**: React 19, Vite 6, TypeScript 5.8, Tailwind CSS 4, React Router 7, Lucide React, `qrcode`
- **Backend**: Node.js, Express 4, `compression`, Server-Side Open Graph Injection
- **Database & Auth**: Firebase Authentication (Google Sign-In), Cloud Firestore, Firebase Admin SDK
- **Keamanan**: Validasi ketat di server (`POST/PATCH /api/invitations`, transactional slug claim, magic-bytes upload check, rate limiting), Content Security Policy (CSP), dan `firestore.rules` teruji ESLint
- **Aset Audio**: GitHub + jsDelivr CDN ([`adimhsd/e-invitation-music`](https://github.com/adimhsd/e-invitation-music))

## Struktur Proyek

```text
e-invitation/
├── docs/screenshots/          # Dokumentasi tangkapan layar aplikasi
├── public/                    # Aset statis, ikon PWA, manifest, sw.js, og-default.png
├── src/
│   ├── components/            # Komponen UI (Navbar, InvitationRenderer, MusicPicker, ShareModal, dll.)
│   ├── config/                # Definisi kategori acara & template bawaan
│   ├── context/               # AuthContext, ThemeContext, ToastContext
│   ├── pages/                 # Halaman publik, dashboard pengguna, editor, tamu, RSVP, admin
│   ├── styles/                # Design system Yaru Dark/Light (yaru.css)
│   ├── types/                 # Definisi tipe TypeScript
│   └── utils/                 # Kompresi gambar JPEG/WebP, helper WhatsApp, CSV, tanggal
├── firestore.rules            # Aturan keamanan Cloud Firestore
├── firebase-blueprint.json    # Referensi skema koleksi Firestore
├── firebase-applet-config.example.json
├── server.js                  # Server Express, API publik/privat/admin, SSR Open Graph & static hosting
├── vite.config.ts
├── LICENSE                    # Lisensi MIT
└── package.json
```

## Persiapan & Menjalankan Lokal

### 1. Prasyarat
- Node.js 20+ (atau [Bun](https://bun.sh/))
- Proyek Firebase dengan **Authentication (Google Sign-In)** dan **Cloud Firestore** (nama database contoh: `e-invitation-db`)
- Kredensial **Firebase Admin SDK** untuk `server.js` (melalui `gcloud auth application-default login` atau environment variable `GOOGLE_APPLICATION_CREDENTIALS`)

### 2. Konfigurasi Firebase
Salin berkas konfigurasi contoh lalu lengkapi nilainya sesuai proyek Firebase Anda:

```bash
cp firebase-applet-config.example.json firebase-applet-config.json
```

Pastikan domain `localhost` terdaftar di **Firebase Console → Authentication → Settings → Authorized domains**.

### 3. Pasang Dependensi

```bash
bun install
# atau
npm install
```

### 4. Jalankan Aplikasi

- **Build produksi & jalankan server (port 8080):**
  ```bash
  bun run build
  bun run start
  ```
- **Mode pengembangan frontend (Vite HMR di port 5173 dengan proxy `/api` ke port 8080):**
  ```bash
  bun run dev
  ```
- **Validasi aturan keamanan Firestore:**
  ```bash
  bun run lint:rules
  ```

## Variabel Lingkungan (Opsional)

| Variabel | Default | Keterangan |
| :--- | :--- | :--- |
| `PORT` | `8080` | Port server HTTP Express |
| `PUBLIC_BASE_URL` | `https://e-invitation.cloud.run` | URL dasar kanonis untuk SSR Open Graph & canonical link |
| `INITIAL_ADMIN_EMAILS` | *(kosong)* | Daftar email admin tambahan (dipisahkan koma) untuk inisialisasi awal |
| `MUSIC_CATALOG_URL` | `https://raw.githubusercontent.com/adimhsd/e-invitation-music/main/catalog.json` | Sumber katalog JSON musik latar |

## Pustaka Musik Latar

Daftar lagu siap pakai dimuat secara dinamis oleh endpoint `GET /api/public/music` dari repositori terpisah:
**[`https://github.com/adimhsd/e-invitation-music`](https://github.com/adimhsd/e-invitation-music)**

Anda dapat mengganti sumber katalog musik dengan mengatur variabel lingkungan `MUSIC_CATALOG_URL` ke repositori atau endpoint JSON milik Anda sendiri (tanpa perlu mengubah kode atau deploy ulang server).

## Keamanan & Firestore Rules

- Jangan pernah melakukan *commit* pada `firebase-applet-config.json`, berkas `.env*`, atau *service account key* (sudah dikecualikan di `.gitignore`).
- Gunakan `firebase-applet-config.example.json` sebagai referensi struktur konfigurasi.
- Seluruh operasi pembuatan/pembaruan undangan, klaim slug, unggah foto, penambahan tamu, RSVP, ucapan, dan aksi moderasi admin melalui API server terautentikasi dan transaksi Firestore.
- Sebelum melakukan deploy `firestore.rules`, selalu jalankan `npm run lint:rules` atau `bun run lint:rules`.

## Kontribusi

Proyek ini terbuka untuk kontribusi! Silakan ikuti langkah berikut:

1. *Fork* repositori ini.
2. Buat *branch* baru untuk fitur atau perbaikan Anda (`git checkout -b feat/nama-fitur`).
3. Pastikan build dan lint berjalan tanpa error (`npm run build && npm run lint:rules`).
4. *Commit* perubahan Anda dengan pesan yang jelas.
5. *Push* ke branch tersebut lalu ajukan **Pull Request**.

## Lisensi

Proyek ini dirilis sebagai perangkat lunak *open source* di bawah [Lisensi MIT](LICENSE).

Copyright © 2026 [Adi Muhamad Muhsidi](https://adi-muhamad.my.id)

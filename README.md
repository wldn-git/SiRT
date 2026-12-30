# SiRT — Sistem Informasi, Administrasi & Buku Saku Sekretaris RT (Ramah Lansia)

Aplikasi web lengkap untuk manajemen RT dengan **Portal Warga tanpa login (ramah lansia)**, **Dashboard Pengurus berotoritas 3 jabatan**, **Buku Saku Sekretaris RT**, **Log Aktivitas khusus Sekretaris**, dan dukungan **Dual-Mode Database (SQLite Lokal + Turso Cloud untuk Vercel)**.

## Fitur Utama

- **Portal Warga Tanpa Login (`/`)**: Pengatur ukuran huruf (`A / A+ / A++`), ajukan & cek status surat pengantar, jadwal & pengumuman (mendukung upload flyer / foto mendiang + tombol *Perbesar Gambar* lightbox), transparansi kas RT, dan kontak cepat WhatsApp.
- **Dashboard Pengurus (`/pengurus`)**: Ringkasan warga & KK, daftar warga lansia (≥60 thn) yang perlu perhatian, antrean surat, saldo kas.
- **Data Warga, KK & Mutasi (`/pengurus/warga`)**: Filter lansia/rentan/kontrak, kontak darurat keluarga, rekap laporan RW/Kelurahan, dan Export CSV.
- **Layanan Surat Pengantar & Buku Agenda (`/pengurus/surat`)**: Penomoran otomatis (`001/SP-RT.../RW.../XII/2026`), arsip surat masuk/keluar, notifikasi WA, dan cetak PDF A4 resmi (`/cetak/surat/[id]`).
- **Notulen Rapat & Pengumuman Kegiatan (`/pengurus/notulen`)**: Salin format broadcast Grup WA, upload flyer/foto (kompresi otomatis di browser), dan cetak PDF Notulen A4 (`/cetak/notulen/[id]`).
- **Kas RT & Iuran Bulanan (`/pengurus/keuangan`)**: Checklist iuran per KK sinkron otomatis ke Buku Kas Masuk + pengingat WA santun.
- **Buku Saku & SOP Sekretaris (`/pengurus/buku-saku`)**: Checklist tugas harian–tahunan, kamus syarat surat, tata penomoran & 5 buku wajib RT, panduan ramah lansia, dan template chat WA resmi.
- **Log Aktivitas Khusus Sekretaris (`/pengurus/log`)**: Memantau login, logout, login gagal, akses ditolak, dan seluruh aktivitas Ketua & Bendahara.

## Matriks Otoritas 3 Jabatan

Akun awal bawaan (kata sandi terpisah per jabatan, default awal **`rt12345`** — segera ubah di **Pengaturan RT**):
- `sekretaris` (**Sekretaris RT**): Admin penuh Warga/Surat/Notulen/Pengumuman/Profil/Reset Password + **Log Aktivitas khusus Sekretaris**. Kas & Iuran: *Lihat saja*.
- `ketua` (**Ketua RT**): Backup Surat/Warga/Notulen (tanpa hapus permanen), Pengumuman penuh, Edit Profil RT. Kas & Iuran: *Lihat saja*.
- `bendahara` (**Bendahara RT**): **Pemilik penuh Kas & Iuran**, Pengumuman penuh. Warga/Surat/Notulen/Profil: *Lihat saja*.

## 1. Menjalankan Secara Lokal (SQLite Lokal)

```bash
npm install
npm run dev
```

Buka **http://localhost:3000**. Saat `TURSO_DATABASE_URL` kosong, aplikasi otomatis memakai SQLite lokal di `data/sirt.db` dan folder `data/uploads/pengumuman/`.

## 2. Simpan (Push) ke GitHub

1. Repository sudah disiapkan di **https://github.com/wldn-git/SiRT.git**.
2. Di terminal folder `F:\sistem-rt`, jalankan:

```powershell
git remote add origin https://github.com/wldn-git/SiRT.git
git push -u origin main
```

> Catatan: File database lokal (`data/*.db`), gambar upload lokal (`data/uploads/`), dan `.env*` sudah otomatis diabaikan oleh `.gitignore` sehingga data sensitif warga **tidak** ikut ter-upload ke GitHub.

## 3. Deploy Gratis ke Vercel + Turso (Online 24 Jam)

1. Buat database SQLite gratis di **https://turso.tech** (Starter Plan — \$0/bulan, 5 GB, tidak auto-pause).
2. Salin **Database URL** (`libsql://...`) dan buat **Auth Token**.
3. Buka **https://vercel.com** → *Add New Project* → pilih repo GitHub `sistem-rt`.
4. Tambahkan **Environment Variables** berikut di Vercel:
   - `TURSO_DATABASE_URL` = URL `libsql://...` dari Turso
   - `TURSO_AUTH_TOKEN` = Token dari Turso
   - `SIRT_SESSION_SECRET` = teks acak panjang minimal 32 karakter
5. Klik **Deploy**. Saat pertama kali diakses, tabel & data awal otomatis dibuat di Turso!
6. Segera login sebagai `sekretaris`, `ketua`, dan `bendahara` dengan sandi awal `rt12345`, lalu **ubah kata sandi masing-masing akun** di menu **Pengaturan RT**.

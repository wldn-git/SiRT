export interface ChecklistItem {
  id: string;
  grup: "Harian" | "Mingguan" | "Bulanan" | "Tahunan & Khusus";
  judul: string;
  keterangan: string;
}

export const CHECKLIST_TUGAS_SEKRETARIS: ChecklistItem[] = [
  {
    id: "h-1",
    grup: "Harian",
    judul: "Cek permohonan Surat Pengantar warga",
    keterangan: "Buka menu Layanan Surat atau pesan WA masuk. Dahulukan kebutuhan warga sepuh / darurat berobat.",
  },
  {
    id: "h-2",
    grup: "Harian",
    judul: "Catat nomor surat & arsipkan Surat Keluar",
    keterangan: "Pastikan setiap surat pengantar yang ditandatangani Ketua RT punya nomor urut rapi di Buku Agenda.",
  },
  {
    id: "m-1",
    grup: "Mingguan",
    judul: "Pantau & sapa warga lansia yang tinggal sendiri",
    keterangan: "Tanyakan kabar secara ramah lewat WA keluarga atau kunjungan singkat saat ada waktu luang.",
  },
  {
    id: "m-2",
    grup: "Mingguan",
    judul: "Catat warga baru masuk (kontrak/kos/pindah)",
    keterangan: "Minta fotokopi KK/KTP & nomor HP darurat keluarga dalam 1x24 jam untuk keamanan lingkungan.",
  },
  {
    id: "b-1",
    grup: "Bulanan",
    judul: "Rekap laporan jumlah KK, warga, & mutasi ke RW",
    keterangan: "Gunakan tab Rekap Laporan RW/Kelurahan di menu Data Warga lalu cetak atau export CSV.",
  },
  {
    id: "b-2",
    grup: "Bulanan",
    judul: "Sinkronisasi iuran bulanan & laporan kas bersama Bendahara",
    keterangan: "Umumkan saldo kas secara transparan di papan pengumuman / grup WA supaya warga merasa tenang.",
  },
  {
    id: "b-3",
    grup: "Bulanan",
    judul: "Kirim pengingat jadwal Posyandu Lansia / kegiatan RT",
    keterangan: "Gunakan tombol 'Salin Teks Broadcast Grup WA' agar pengumuman rapi dan mudah dibaca warga sepuh.",
  },
  {
    id: "t-1",
    grup: "Tahunan & Khusus",
    judul: "Buat Notulen setiap Rapat Warga & arsipkan",
    keterangan: "Catat tanggal, jumlah hadir, hasil musyawarah, dan keputusan agar tidak terjadi salah paham di kemudian hari.",
  },
  {
    id: "t-2",
    grup: "Tahunan & Khusus",
    judul: "Verifikasi ulang data KK, Bansos, & Kontak Darurat",
    keterangan: "Setahun sekali pastikan nomor HP anak/wali warga lansia masih aktif dan belum berganti.",
  },
  {
    id: "t-3",
    grup: "Tahunan & Khusus",
    judul: "Siapkan berkas LPJ & arsip rapi menjelang pergantian pengurus",
    keterangan: "Serah terimakan database warga, buku kas, stempel RT, serta arsip surat masuk/keluar secara tertulis.",
  },
];

export interface SyaratSurat {
  nama: string;
  perluCek: string[];
  catatanSekretaris: string;
}

export const KAMUS_SYARAT_SURAT: SyaratSurat[] = [
  {
    nama: "KTP Baru / Perpanjangan / Hilang",
    perluCek: [
      "Fotokopi Kartu Keluarga (KK) terbaru",
      "KTP lama (jika rusak/perpanjangan) atau Surat Kehilangan Polisi (jika hilang)",
      "Sudah berusia 17 tahun / sudah menikah (untuk KTP baru)",
    ],
    catatanSekretaris: "Pastikan NIK dan ejaan nama di Surat Pengantar persis sama dengan KK.",
  },
  {
    nama: "Kartu Keluarga (KK) Baru / Tambah / Pisah",
    perluCek: [
      "KK asli/fotokopi yang lama",
      "Buku Nikah / Akta Nikah (jika pisah KK pasangan baru)",
      "Surat Keterangan Lahir dari Bidan/RS (jika tambah anggota bayi)",
    ],
    catatanSekretaris: "Ingatkan warga agar nanti menyerahkan fotokopi KK barunya ke RT untuk pembaruan data.",
  },
  {
    nama: "Surat Keterangan Domisili",
    perluCek: [
      "Fotokopi KTP & KK pemohon",
      "Khusus warga kontrak/kos: konfirmasi izin/pengetahuan pemilik rumah",
      "Tujuan domisili jelas (bank, sekolah, pekerjaan, BPJS, dll.)",
    ],
    catatanSekretaris: "Tuliskan sejak kapan warga tersebut menetap di alamat RT bila diketahui.",
  },
  {
    nama: "Pengantar SKCK (Kepolisian)",
    perluCek: [
      "Fotokopi KTP & KK",
      "Fotokopi Akta Kelahiran / Ijazah terakhir",
      "Pas foto 4x6 latar merah (untuk dibawa ke Polsek/Polres)",
    ],
    catatanSekretaris: "Tulis keperluan spesifik (melamar kerja, CPNS, dll.) di kolom keterangan.",
  },
  {
    nama: "Surat Keterangan Tidak Mampu (SKTM) / Bansos / Berobat",
    perluCek: [
      "Fotokopi KTP & KK",
      "Surat keterangan / rujukan Puskesmas atau kebutuhan sekolah/beasiswa",
      "Verifikasi ringan oleh Ketua RT agar bantuan tepat sasaran",
    ],
    catatanSekretaris: "Untuk warga lansia yang butuh berobat segera, prioritaskan pembuatan di hari yang sama.",
  },
  {
    nama: "Surat Keterangan Usaha (SKU)",
    perluCek: [
      "Fotokopi KTP & KK",
      "Nama jenis usaha & alamat tempat usaha di wilayah RT",
      "Foto tempat usaha (biasanya diminta pihak Kelurahan/Bank)",
    ],
    catatanSekretaris: "Pastikan usaha benar-benar berada di lingkungan RT dan tidak mengganggu tetangga.",
  },
  {
    nama: "Pengantar Nikah (Model N1–N4)",
    perluCek: [
      "Fotokopi KTP & KK calon pengantin dan orang tua",
      "Fotokopi Akta Kelahiran & Ijazah terakhir",
      "Akta Cerai / Surat Kematian pasangan (bila status duda/janda)",
    ],
    catatanSekretaris: "Surat RT hanya sebagai pengantar ke Kelurahan/KUA; jelaskan status jejaka/perawan/duda/janda dengan benar.",
  },
  {
    nama: "Surat Keterangan Kematian",
    perluCek: [
      "Surat keterangan kematian dari RS/Dokter (jika wafat di RS)",
      "KTP & KK almarhum/almarhumah",
      "KTP pelapor (keluarga terdekat)",
    ],
    catatanSekretaris: "Setelah surat terbit, jangan lupa catat di menu Mutasi Warga agar status otomatis berubah menjadi 'Meninggal'.",
  },
  {
    nama: "Pengantar Pindah Datang / Keluar",
    perluCek: [
      "Fotokopi KTP & KK lengkap",
      "Alamat tujuan pindah (untuk pindah keluar) atau SKPWNI daerah asal (untuk pindah datang)",
      "Pastikan tidak ada tunggakan administrasi RT yang tertinggal",
    ],
    catatanSekretaris: "Catat di menu Mutasi Warga agar laporan jumlah penduduk ke RW tetap akurat.",
  },
];

export const LIMA_BUKU_WAJIB_RT = [
  {
    judul: "1. Buku Induk Penduduk & Kartu Keluarga",
    fungsi: "Mencatat seluruh warga tetap maupun kontrak (NIK, No. KK, tanggal lahir, status rentan, kontak darurat).",
    diApp: "Menu: Data Warga & KK",
  },
  {
    judul: "2. Buku Mutasi Warga",
    fungsi: "Mencatat perubahan jumlah warga: pindah masuk, pindah keluar, kelahiran, dan kematian.",
    diApp: "Menu: Data Warga → Tab Mutasi Warga",
  },
  {
    judul: "3. Buku Agenda Surat Masuk & Keluar",
    fungsi: "Mencatat nomor, tanggal, pengirim/tujuan, dan perihal setiap surat agar mudah dicari saat dibutuhkan.",
    diApp: "Menu: Layanan Surat → Tab Buku Agenda",
  },
  {
    judul: "4. Buku Notulen & Daftar Hadir Rapat",
    fungsi: "Merekam jalannya musyawarah warga, keputusan bersama, dan tindak lanjut pengurus.",
    diApp: "Menu: Notulen & Kegiatan",
  },
  {
    judul: "5. Buku Kas & Iuran Warga (bersama Bendahara)",
    fungsi: "Menjaga transparansi uang masuk, pengeluaran operasional RT, dan status iuran bulanan per KK.",
    diApp: "Menu: Kas & Iuran",
  },
];

export const TIPS_RAMAH_LANSIA = [
  {
    judul: "Simpan Kontak Anak / Wali Terdekat",
    isi: "Pada warga lansia, sering kali nomor HP utama jarang dibuka atau dipegang anak. Pastikan kolom 'Kontak Keluarga Darurat' selalu terisi di Data Warga.",
  },
  {
    judul: "Gunakan Bahasa Sopan, Jelas & Singkat di WhatsApp",
    isi: "Hindari singkatan berlebihan (spt 'yg', 'dgn', 'tdk'). Awali dengan salam hormat ('Assalamualaikum Bapak/Ibu...'), tulis tanggal dan jam secara lengkap, dan gunakan spasi antar paragraf.",
  },
  {
    judul: "Layanan 'Jemput Bola' untuk Surat Pengantar",
    isi: "Banyak warga sepuh sungkan atau kesulitan berjalan ke rumah Ketua RT. Sekretaris bisa membantu mengambil data via WA/kunjungan, mencetakkan surat, meminta tanda tangan Ketua RT, lalu mengantarnya.",
  },
  {
    judul: "Perhatikan Jam Kegiatan & Fasilitas Nyaman",
    isi: "Jika mengundang rapat atau kerja bakti, jadwalkan tidak terlalu malam, sediakan kursi yang memadai, minum hangat, dan hindari pengeras suara terlalu bising.",
  },
  {
    judul: "Sinergi dengan Kader Posyandu Lansia",
    isi: "Data warga berusia 60 tahun ke atas di aplikasi ini bisa dicetak/export untuk membantu kader Posyandu & Puskesmas mendata cek tensi, gula darah, maupun program Bansos.",
  },
];

export interface WaTemplate {
  id: string;
  judul: string;
  isi: string;
}

export const BANK_TEMPLATE_WA: WaTemplate[] = [
  {
    id: "undangan-rapat",
    judul: "Undangan Rapat Warga RT",
    isi: `Assalamualaikum Warahmatullahi Wabarakatuh / Salam Sejahtera.

Yth. Bapak/Ibu Warga {RT} / {RW} {LINGKUNGAN},

Dengan hormat, kami mengundang Bapak/Ibu untuk hadir pada acara *Rapat Warga* yang insyaAllah akan dilaksanakan pada:

📅 Hari / Tanggal : [Isi Hari, Tanggal]
⏰ Waktu : [Isi Jam, mis. 19.30 WIB - selesai]
📍 Tempat : [Isi Lokasi]
📋 Agenda : [Isi Agenda Rapat]

Apabila Bapak/Ibu berhalangan hadir atau beristirahat, mohon dapat diwakili anggota keluarga. Atas perhatian dan kehadirannya kami ucapkan terima kasih.

Hormat kami,
*Pengurus {RT} / {RW}*
Sekretaris: {SEKRETARIS}`,
  },
  {
    id: "posyandu-lansia",
    judul: "Pengumuman Posyandu Lansia / Cek Kesehatan",
    isi: `Assalamualaikum Warahmatullahi Wabarakatuh.

Kabar baik untuk Bapak/Ibu Warga {RT} / {RW} {LINGKUNGAN}.

Akan dilaksanakan kegiatan *Posyandu Lansia & Pemeriksaan Kesehatan Gratis* (cek tensi & gula darah):

📅 Hari / Tanggal : [Isi Hari, Tanggal]
⏰ Waktu : 08.00 - 11.00 WIB
📍 Tempat : Balai RW / [Isi Lokasi]

Mohon Bapak/Ibu berkenan hadir dengan membawa *KTP / Kartu BPJS*. Bila memerlukan bantuan menuju lokasi, silakan membalas pesan ini.

Sehat selalu untuk kita semua. 🙏

Salam hangat,
*Pengurus {RT} / {RW}*`,
  },
  {
    id: "iuran-santun",
    judul: "Pengingat Iuran Bulanan (Sopan & Halus)",
    isi: `Assalamualaikum Warahmatullahi Wabarakatuh.

Selamat pagi/siang Bapak/Ibu [Nama Warga], semoga sekeluarga selalu diberikan kesehatan dan kelancaran rezeki.

Mohon izin mengingatkan dengan hormat terkait *iuran kas bulanan {RT} / {RW}* periode [Bulan Tahun] sebesar *[Nominal]*.

Apabila sudah dititipkan/ditransfer sebelumnya, mohon abaikan pesan ini atau kirimkan konfirmasi agar kami catat di Buku Kas. Terima kasih atas dukungan dan kerja samanya untuk lingkungan kita. 🙏

Hormat kami,
*Pengurus {RT} / {RW}*`,
  },
  {
    id: "kabar-duka",
    judul: "Pengumuman Kabar Duka Cita",
    isi: `Inna lillahi wa inna ilaihi raji'un / Berita Duka Cita.

Telah berpulang ke rahmatullah saudara/orang tua kita tercinta:
*Almarhum/Almarhumah [Nama Lengkap]*
Alamat: [Alamat Rumah]

Rumah duka: [Alamat]
Rencana pemakaman: [Hari, Jam, TPU]

Semoga amal ibadah beliau diterima di sisi Tuhan Yang Maha Esa, dan keluarga yang ditinggalkan diberikan ketabahan serta keikhlasan.

*Pengurus {RT} / {RW} {LINGKUNGAN}*`,
  },
  {
    id: "sambut-warga-baru",
    judul: "Sambutan Warga Baru & Pendataan",
    isi: `Assalamualaikum / Salam Sejahtera Bapak/Ibu [Nama Warga Baru],

Selamat datang dan selamat bergabung di lingkungan *{RT} / {RW} {LINGKUNGAN}*.

Untuk ketertiban administrasi serta keamanan bersama (termasuk bila ada keperluan mendesak), mohon kesediaan Bapak/Ibu melengkapi data berikut atau menyerahkan fotokopi KK & KTP:
1. Nama Kepala Keluarga & Anggota:
2. Alamat / No. Rumah:
3. Status Hunian (Tetap / Kontrak):
4. Nomor HP Darurat Keluarga:

Jika ada pertanyaan seputar lingkungan atau layanan surat, silakan hubungi kami kapan saja. Terima kasih.

Salam hangat,
*{SEKRETARIS} — Sekretaris {RT}*`,
  },
];

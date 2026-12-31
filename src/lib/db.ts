import fs from "node:fs";
import path from "node:path";
import { createClient, type InValue } from "@libsql/client/web";
import { hashPassword } from "./auth";
import { getCurrentPeriode, getTodayISO } from "./utils";

interface SqliteStatement {
  run(...params: unknown[]): { changes: number | bigint; lastInsertRowid: number | bigint };
  get<T = Record<string, unknown>>(...params: unknown[]): T | undefined;
  all<T = Record<string, unknown>>(...params: unknown[]): T[];
}

interface SqliteDB {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatement;
}

interface SqliteModule {
  DatabaseSync: new (filePath: string) => SqliteDB;
}

export interface DbExecResult {
  changes: number;
  lastInsertRowid: number;
}

export interface DbClient {
  exec(sql: string): Promise<void>;
  run(sql: string, ...params: unknown[]): Promise<DbExecResult>;
  get<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T | undefined>;
  all<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T[]>;
}

export interface ProfilRT {
  id: number;
  nomor_rt: string;
  nomor_rw: string;
  nama_lingkungan: string;
  kelurahan: string;
  kecamatan: string;
  kota: string;
  provinsi: string;
  kode_pos: string;
  nama_ketua_rt: string;
  nama_sekretaris: string;
  nama_bendahara: string;
  nama_ketua_rw: string;
  wa_sekretaris: string;
  wa_ketua: string;
  wa_darurat: string;
  iuran_bulanan: number;
  password_pengurus?: string;
}

export interface KartuKeluarga {
  id: number;
  no_kk: string;
  kepala_keluarga: string;
  alamat: string;
  no_rumah: string;
  status_hunian: "Tetap" | "Kontrak" | "Kos";
  catatan: string;
  created_at: string;
}

export interface Warga {
  id: number;
  kk_id: number | null;
  nik: string;
  nama: string;
  jenis_kelamin: "L" | "P";
  tempat_lahir: string;
  tanggal_lahir: string;
  agama: string;
  pekerjaan: string;
  status_kawin: string;
  hubungan_keluarga: string;
  no_wa: string;
  status_warga: "Aktif" | "Pindah" | "Meninggal";
  kategori_rentan: string;
  kontak_keluarga_darurat: string;
  created_at: string;
  alamat?: string;
  no_rumah?: string;
  no_kk?: string;
  status_hunian?: string;
}

export interface MutasiWarga {
  id: number;
  warga_id: number | null;
  nama_warga: string;
  nik: string;
  jenis_mutasi: "Masuk" | "Keluar" | "Lahir" | "Meninggal";
  tanggal_mutasi: string;
  keterangan: string;
  created_at: string;
}

export interface SuratPengantar {
  id: number;
  nomor_surat: string;
  warga_id: number | null;
  nik_pemohon: string;
  nama_pemohon: string;
  tempat_tgl_lahir: string;
  jenis_kelamin: string;
  agama: string;
  pekerjaan: string;
  alamat: string;
  no_wa: string;
  jenis_keperluan: string;
  keterangan_tambahan: string;
  status: "Menunggu" | "Disetujui" | "Ditolak";
  tanggal_pengajuan: string;
  tanggal_terbit: string;
  sumber: "Warga" | "Pengurus";
}

export interface ArsipSurat {
  id: number;
  kategori: "Masuk" | "Keluar";
  nomor_surat: string;
  tanggal_surat: string;
  pengirim_tujuan: string;
  perihal: string;
  ringkasan: string;
  created_at: string;
}

export interface NotulenRapat {
  id: number;
  judul_rapat: string;
  tanggal: string;
  waktu: string;
  lokasi: string;
  pimpinan_rapat: string;
  jumlah_hadir: number;
  agenda: string;
  pembahasan: string;
  keputusan: string;
  tindak_lanjut: string;
  created_at: string;
}

export interface PengumumanKegiatan {
  id: number;
  judul: string;
  kategori: "Pengumuman" | "Kerja Bakti" | "Posyandu Lansia" | "Rapat Warga" | "Sosial/Duka";
  tanggal_kegiatan: string;
  waktu: string;
  lokasi: string;
  isi: string;
  penting: number;
  aktif: number;
  gambar_url?: string;
  created_at: string;
}

export interface KasTransaksi {
  id: number;
  tanggal: string;
  jenis: "Masuk" | "Keluar";
  kategori: string;
  nominal: number;
  keterangan: string;
  created_at: string;
}

export interface IuranWarga {
  id: number;
  kk_id: number;
  periode: string;
  nominal: number;
  status: "Lunas" | "Belum";
  tanggal_bayar: string;
}

export interface LogAktivitas {
  id: number;
  waktu: string;
  username: string;
  role: string;
  aksi: string;
  modul: string;
  deskripsi: string;
  ip_address: string;
  user_agent: string;
}

export interface AkunPengurus {
  role: "Sekretaris" | "Ketua" | "Bendahara";
  username: string;
  password_hash: string;
  updated_at: string;
}

const SCHEMA_VERSION = 6;

const globalForDb = globalThis as unknown as {
  __sirtDbClient?: DbClient;
  __sirtDbPromise?: Promise<DbClient>;
  __sirtSchemaVersion?: number;
};

export function isTursoMode(): boolean {
  return Boolean(process.env.TURSO_DATABASE_URL?.trim());
}

export function toPlain<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== "object") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => toPlain(item)) as unknown as T;
  }
  return Object.assign({}, value) as T;
}

function normalizeArgs(params: unknown[]): InValue[] {
  return params.map((p) => {
    if (p === undefined) return null;
    if (
      p === null ||
      typeof p === "string" ||
      typeof p === "number" ||
      typeof p === "bigint" ||
      typeof p === "boolean"
    ) {
      return p as InValue;
    }
    if (p instanceof Uint8Array || p instanceof ArrayBuffer) {
      return p as InValue;
    }
    return String(p);
  });
}

function createTursoAdapter(): DbClient {
  const url = process.env.TURSO_DATABASE_URL!.trim();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim() || undefined;
  const client = createClient({ url, authToken });

  return {
    async exec(sql: string) {
      await client.executeMultiple(sql);
    },
    async run(sql: string, ...params: unknown[]): Promise<DbExecResult> {
      const rs = await client.execute({ sql, args: normalizeArgs(params) });
      return {
        changes: Number(rs.rowsAffected ?? 0),
        lastInsertRowid: Number(rs.lastInsertRowid ?? 0),
      };
    },
    async get<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T | undefined> {
      const rs = await client.execute({ sql, args: normalizeArgs(params) });
      const row = rs.rows[0];
      if (!row) return undefined;
      const obj: Record<string, unknown> = {};
      rs.columns.forEach((col, idx) => {
        const val = row[idx];
        obj[col] = typeof val === "bigint" ? Number(val) : val;
      });
      return obj as T;
    },
    async all<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T[]> {
      const rs = await client.execute({ sql, args: normalizeArgs(params) });
      return rs.rows.map((row) => {
        const obj: Record<string, unknown> = {};
        rs.columns.forEach((col, idx) => {
          const val = row[idx];
          obj[col] = typeof val === "bigint" ? Number(val) : val;
        });
        return obj as T;
      });
    },
  };
}

function createLocalSqliteAdapter(): DbClient {
  const getBuiltin = (
    process as unknown as { getBuiltinModule?: (name: string) => unknown }
  ).getBuiltinModule;
  if (typeof getBuiltin !== "function") {
    throw new Error(
      "Runtime Node.js tidak mendukung process.getBuiltinModule('node:sqlite'). Gunakan Node.js v22.5+ / v24+ atau isi TURSO_DATABASE_URL untuk mode cloud."
    );
  }
  const sqlite = getBuiltin("node:sqlite") as SqliteModule | undefined;
  if (!sqlite || !sqlite.DatabaseSync) {
    throw new Error("Modul bawaan node:sqlite tidak ditemukan.");
  }

  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const dbPath = path.join(dataDir, "sirt.db");
  const db = new sqlite.DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  return {
    async exec(sql: string) {
      db.exec(sql);
    },
    async run(sql: string, ...params: unknown[]): Promise<DbExecResult> {
      const res = db.prepare(sql).run(...params);
      return {
        changes: Number(res.changes ?? 0),
        lastInsertRowid: Number(res.lastInsertRowid ?? 0),
      };
    },
    async get<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T | undefined> {
      const row = db.prepare(sql).get<T>(...params);
      return row === undefined ? undefined : toPlain(row);
    },
    async all<T = Record<string, unknown>>(sql: string, ...params: unknown[]): Promise<T[]> {
      const rows = db.prepare(sql).all<T>(...params);
      return toPlain(rows);
    },
  };
}

async function initSchema(db: DbClient) {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS profil_rt (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      nomor_rt TEXT NOT NULL DEFAULT '03',
      nomor_rw TEXT NOT NULL DEFAULT '05',
      nama_lingkungan TEXT NOT NULL DEFAULT 'Perum Sinar Kompas Utama (SKU) Tambun',
      kelurahan TEXT NOT NULL DEFAULT 'Mekarsari',
      kecamatan TEXT NOT NULL DEFAULT 'Tambun Selatan',
      kota TEXT NOT NULL DEFAULT 'Kabupaten Bekasi',
      provinsi TEXT NOT NULL DEFAULT 'Jawa Barat',
      kode_pos TEXT NOT NULL DEFAULT '17150',
      nama_ketua_rt TEXT NOT NULL DEFAULT 'Bpk. H. Suryono',
      nama_sekretaris TEXT NOT NULL DEFAULT 'Wildan Maradona',
      nama_bendahara TEXT NOT NULL DEFAULT 'Ibu Hj. Aminah',
      nama_ketua_rw TEXT NOT NULL DEFAULT 'Bpk. Drs. Hendra Wijaya',
      wa_sekretaris TEXT NOT NULL DEFAULT '6281321733988',
      wa_ketua TEXT NOT NULL DEFAULT '6281298765432',
      wa_darurat TEXT NOT NULL DEFAULT '6281122334455',
      iuran_bulanan INTEGER NOT NULL DEFAULT 35000,
      password_pengurus TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS kartu_keluarga (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      no_kk TEXT UNIQUE NOT NULL,
      kepala_keluarga TEXT NOT NULL,
      alamat TEXT NOT NULL,
      no_rumah TEXT DEFAULT '',
      status_hunian TEXT NOT NULL DEFAULT 'Tetap',
      catatan TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS warga (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kk_id INTEGER REFERENCES kartu_keluarga(id) ON DELETE SET NULL,
      nik TEXT UNIQUE NOT NULL,
      nama TEXT NOT NULL,
      jenis_kelamin TEXT NOT NULL DEFAULT 'L',
      tempat_lahir TEXT DEFAULT '',
      tanggal_lahir TEXT DEFAULT '',
      agama TEXT DEFAULT 'Islam',
      pekerjaan TEXT DEFAULT '',
      status_kawin TEXT DEFAULT 'Kawin',
      hubungan_keluarga TEXT DEFAULT 'Kepala Keluarga',
      no_wa TEXT DEFAULT '',
      status_warga TEXT NOT NULL DEFAULT 'Aktif',
      kategori_rentan TEXT DEFAULT '',
      kontak_keluarga_darurat TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mutasi_warga (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      warga_id INTEGER,
      nama_warga TEXT NOT NULL,
      nik TEXT DEFAULT '',
      jenis_mutasi TEXT NOT NULL,
      tanggal_mutasi TEXT NOT NULL,
      keterangan TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS surat_pengantar (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nomor_surat TEXT DEFAULT '',
      warga_id INTEGER,
      nik_pemohon TEXT DEFAULT '',
      nama_pemohon TEXT NOT NULL,
      tempat_tgl_lahir TEXT DEFAULT '',
      jenis_kelamin TEXT DEFAULT '',
      agama TEXT DEFAULT 'Islam',
      pekerjaan TEXT DEFAULT '',
      alamat TEXT DEFAULT '',
      no_wa TEXT DEFAULT '',
      jenis_keperluan TEXT NOT NULL,
      keterangan_tambahan TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Menunggu',
      tanggal_pengajuan TEXT NOT NULL,
      tanggal_terbit TEXT DEFAULT '',
      sumber TEXT NOT NULL DEFAULT 'Warga'
    );

    CREATE TABLE IF NOT EXISTS arsip_surat (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kategori TEXT NOT NULL,
      nomor_surat TEXT NOT NULL,
      tanggal_surat TEXT NOT NULL,
      pengirim_tujuan TEXT NOT NULL,
      perihal TEXT NOT NULL,
      ringkasan TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notulen_rapat (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      judul_rapat TEXT NOT NULL,
      tanggal TEXT NOT NULL,
      waktu TEXT DEFAULT '',
      lokasi TEXT DEFAULT '',
      pimpinan_rapat TEXT DEFAULT '',
      jumlah_hadir INTEGER DEFAULT 0,
      agenda TEXT DEFAULT '',
      pembahasan TEXT DEFAULT '',
      keputusan TEXT DEFAULT '',
      tindak_lanjut TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pengumuman_kegiatan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      judul TEXT NOT NULL,
      kategori TEXT NOT NULL DEFAULT 'Pengumuman',
      tanggal_kegiatan TEXT DEFAULT '',
      waktu TEXT DEFAULT '',
      lokasi TEXT DEFAULT '',
      isi TEXT NOT NULL,
      penting INTEGER NOT NULL DEFAULT 0,
      aktif INTEGER NOT NULL DEFAULT 1,
      gambar_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS kas_transaksi (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tanggal TEXT NOT NULL,
      jenis TEXT NOT NULL,
      kategori TEXT NOT NULL,
      nominal INTEGER NOT NULL,
      keterangan TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS iuran_warga (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kk_id INTEGER NOT NULL REFERENCES kartu_keluarga(id) ON DELETE CASCADE,
      periode TEXT NOT NULL,
      nominal INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Belum',
      tanggal_bayar TEXT DEFAULT '',
      UNIQUE(kk_id, periode)
    );

    CREATE TABLE IF NOT EXISTS sop_checklist (
      id TEXT PRIMARY KEY,
      selesai INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS log_aktivitas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      waktu TEXT NOT NULL,
      username TEXT NOT NULL,
      role TEXT NOT NULL,
      aksi TEXT NOT NULL,
      modul TEXT NOT NULL,
      deskripsi TEXT NOT NULL,
      ip_address TEXT DEFAULT '',
      user_agent TEXT DEFAULT ''
    );

    CREATE INDEX IF NOT EXISTS idx_log_aktivitas_id ON log_aktivitas(id DESC);

    CREATE TABLE IF NOT EXISTS akun_pengurus (
      role TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_files (
      filename TEXT PRIMARY KEY,
      content_type TEXT NOT NULL,
      data_base64 TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);
}

async function ensureAkunPengurus(db: DbClient) {
  const profil = await db.get<{ password_pengurus?: string }>(
    "SELECT password_pengurus FROM profil_rt WHERE id = 1"
  );
  const fallbackHash = profil?.password_pengurus || hashPassword("rt12345");
  const now = new Date().toISOString();

  await db.run(
    "INSERT OR IGNORE INTO akun_pengurus (role, username, password_hash, updated_at) VALUES (?, ?, ?, ?)",
    "Sekretaris",
    "sekretaris",
    fallbackHash,
    now
  );
  await db.run(
    "INSERT OR IGNORE INTO akun_pengurus (role, username, password_hash, updated_at) VALUES (?, ?, ?, ?)",
    "Ketua",
    "ketua",
    fallbackHash,
    now
  );
  await db.run(
    "INSERT OR IGNORE INTO akun_pengurus (role, username, password_hash, updated_at) VALUES (?, ?, ?, ?)",
    "Bendahara",
    "bendahara",
    fallbackHash,
    now
  );
}

async function ensurePengumumanGambarColumn(db: DbClient) {
  const cols = await db.all<{ name: string }>("PRAGMA table_info(pengumuman_kegiatan)");
  const hasGambar = cols.some((c) => c.name === "gambar_url");
  if (!hasGambar) {
    await db.exec("ALTER TABLE pengumuman_kegiatan ADD COLUMN gambar_url TEXT NOT NULL DEFAULT ''");
  }
}

async function upgradeLegacyDummyProfil(db: DbClient) {
  await db.run(
    `UPDATE profil_rt SET
      nomor_rt = '03',
      nomor_rw = '05',
      nama_lingkungan = 'Perum Sinar Kompas Utama (SKU) Tambun',
      kelurahan = 'Mekarsari',
      kecamatan = 'Tambun Selatan',
      kota = 'Kabupaten Bekasi',
      provinsi = 'Jawa Barat',
      kode_pos = '17150',
      nama_sekretaris = 'Wildan Maradona',
      wa_sekretaris = '6281321733988'
     WHERE id = 1
       AND nama_lingkungan = 'Perumahan Griya Asri'
       AND nama_sekretaris = 'Sdr. Andi Pratama'`
  );
}

async function seedIfEmpty(db: DbClient) {
  const existing = await db.get("SELECT id FROM profil_rt WHERE id = 1");
  if (existing) return;

  const today = getTodayISO();
  const periode = getCurrentPeriode();
  const defaultHash = hashPassword("rt12345");

  await db.run(
    `INSERT INTO profil_rt (
      id, nomor_rt, nomor_rw, nama_lingkungan, kelurahan, kecamatan, kota, provinsi, kode_pos,
      nama_ketua_rt, nama_sekretaris, nama_bendahara, nama_ketua_rw,
      wa_sekretaris, wa_ketua, wa_darurat, iuran_bulanan, password_pengurus
    ) VALUES (1, '03', '05', 'Perum Sinar Kompas Utama (SKU) Tambun', 'Mekarsari', 'Tambun Selatan', 'Kabupaten Bekasi', 'Jawa Barat', '17150',
      'Bpk. H. Suryono', 'Wildan Maradona', 'Ibu Hj. Aminah', 'Bpk. Drs. Hendra Wijaya',
      '6281321733988', '6281298765432', '6281122334455', 35000, ?)`,
    defaultHash
  );

  const insertKK = async (
    noKk: string,
    kepala: string,
    alamat: string,
    noRumah: string,
    statusHunian: string,
    catatan: string
  ) =>
    (
      await db.run(
        `INSERT INTO kartu_keluarga (no_kk, kepala_keluarga, alamat, no_rumah, status_hunian, catatan, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        noKk,
        kepala,
        alamat,
        noRumah,
        statusHunian,
        catatan,
        today
      )
    ).lastInsertRowid;

  const kk1 = await insertKK("3273010101010001", "H. Suryono", "Jl. Melati No. 01", "01", "Tetap", "Ketua RT — rumah terbuka untuk layanan warga");
  const kk2 = await insertKK("3273010101010002", "Sutrisno", "Jl. Melati No. 04", "04", "Tetap", "Tinggal sendiri — mohon sering disapa & dipantau kesehatan");
  const kk3 = await insertKK("3273010101010003", "Hj. Aminah", "Jl. Melati No. 07", "07", "Tetap", "Bendahara RT — kader Posyandu Lansia");
  const kk4 = await insertKK("3273010101010004", "Bambang Hermawan", "Jl. Kenanga No. 02", "02", "Tetap", "Merawat ibu lansia di rumah");
  const kk5 = await insertKK("3273010101010005", "Wildan Maradona", "Jl. Kenanga No. 09", "09", "Tetap", "Sekretaris RT — layanan digital warga");

  const insertWargaSql = `
    INSERT INTO warga (
      kk_id, nik, nama, jenis_kelamin, tempat_lahir, tanggal_lahir, agama, pekerjaan,
      status_kawin, hubungan_keluarga, no_wa, status_warga, kategori_rentan, kontak_keluarga_darurat, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Aktif', ?, ?, ?)
  `;

  const w1 = (
    await db.run(insertWargaSql, kk1, "3273011205520001", "H. Suryono", "L", "Bandung", "1952-05-12", "Islam", "Pensiunan PNS", "Kawin", "Kepala Keluarga", "081298765432", "Lansia Mandiri", "Rina (Anak) - 081222333444", today)
  ).lastInsertRowid;
  await db.run(insertWargaSql, kk1, "3273015008560002", "Hj. Siti Rahma", "P", "Garut", "1956-08-10", "Islam", "Ibu Rumah Tangga", "Kawin", "Istri", "081298765433", "Lansia Mandiri", "Rina (Anak) - 081222333444", today);

  const w3 = (
    await db.run(insertWargaSql, kk2, "3273010403490001", "Sutrisno", "L", "Solo", "1949-03-04", "Islam", "Pensiunan", "Cerai Mati", "Kepala Keluarga", "081311223344", "Lansia Tinggal Sendiri", "Dewi (Anak di Jakarta) - 081399887766", today)
  ).lastInsertRowid;

  await db.run(insertWargaSql, kk3, "3273014809570001", "Hj. Aminah", "P", "Bandung", "1957-09-08", "Islam", "Pensiunan Guru", "Cerai Mati", "Kepala Keluarga", "081255667788", "Lansia Mandiri", "Fajar (Anak) - 081244556677", today);
  await db.run(insertWargaSql, kk3, "3273011511880003", "Fajar Nugroho", "L", "Bandung", "1988-11-15", "Islam", "Karyawan Swasta", "Belum Kawin", "Anak", "081244556677", "", "", today);

  await db.run(insertWargaSql, kk4, "3273012104610002", "Bambang Hermawan", "L", "Cirebon", "1961-04-21", "Islam", "Wiraswasta", "Kawin", "Kepala Keluarga", "081566778899", "Lansia Mandiri", "Dian (Istri) - 081566778800", today);
  await db.run(insertWargaSql, kk4, "3273015402650003", "Dian Kusuma", "P", "Bandung", "1965-02-14", "Islam", "Ibu Rumah Tangga", "Kawin", "Istri", "081566778800", "Lansia Mandiri", "", today);
  await db.run(insertWargaSql, kk4, "3273014207420001", "Kartini", "P", "Tasikmalaya", "1942-07-02", "Islam", "Tidak Bekerja", "Cerai Mati", "Orang Tua", "", "Lansia Butuh Pendampingan", "Bambang (Anak) - 081566778899", today);

  await db.run(insertWargaSql, kk5, "3273011906960004", "Wildan Maradona", "L", "Bekasi", "1996-06-19", "Islam", "Teknisi", "Kawin", "Kepala Keluarga", "081321733988", "", "", today);
  await db.run(insertWargaSql, kk5, "3273016203980005", "Nadia Putri", "P", "Sumedang", "1998-03-22", "Islam", "Guru Honorer", "Kawin", "Istri", "081234567891", "", "", today);

  await db.run(
    `INSERT INTO mutasi_warga (warga_id, nama_warga, nik, jenis_mutasi, tanggal_mutasi, keterangan, created_at)
     VALUES (?, ?, ?, 'Masuk', ?, 'Warga baru di Jl. Kenanga No. 09, sudah menyerahkan fotokopi KK & KTP.', ?)`,
    null,
    "Wildan Maradona & Nadia Putri",
    "3273011906960004",
    today,
    today
  );

  const insertSuratSql = `
    INSERT INTO surat_pengantar (
      nomor_surat, warga_id, nik_pemohon, nama_pemohon, tempat_tgl_lahir, jenis_kelamin,
      agama, pekerjaan, alamat, no_wa, jenis_keperluan, keterangan_tambahan, status,
      tanggal_pengajuan, tanggal_terbit, sumber
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  await db.run(
    insertSuratSql,
    `001/SP-RT003/RW005/XII/${new Date().getFullYear()}`,
    w1,
    "3273011205520001",
    "H. Suryono",
    "Bandung, 12 Mei 1952",
    "Laki-laki",
    "Islam",
    "Pensiunan PNS",
    "Jl. Melati No. 01, RT 03 / RW 05",
    "081298765432",
    "Surat Keterangan Domisili",
    "Untuk keperluan administrasi bank pensiun Taspen.",
    "Disetujui",
    today,
    today,
    "Pengurus"
  );

  await db.run(
    insertSuratSql,
    "",
    w3,
    "3273010403490001",
    "Sutrisno",
    "Solo, 04 Maret 1949",
    "Laki-laki",
    "Islam",
    "Pensiunan",
    "Jl. Melati No. 04, RT 03 / RW 05",
    "081399887766",
    "Pengantar Berobat / Rujukan BPJS / Bansos",
    "Mohon dibantu diantar ke rumah ya Pak Sekretaris, saya kurang kuat jalan jauh.",
    "Menunggu",
    today,
    "",
    "Warga"
  );

  const insertArsipSql = `
    INSERT INTO arsip_surat (kategori, nomor_surat, tanggal_surat, pengirim_tujuan, perihal, ringkasan, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  await db.run(insertArsipSql, "Masuk", "440/128/PKM-MKS/2026", today, "Puskesmas Mekarsari", "Jadwal Posyandu Lansia & Cek Tensi Gratis", "Pemberitahuan pelaksanaan pemeriksaan tensi, gula darah, dan senam lansia ringan di Balai RW.", today);
  await db.run(insertArsipSql, "Masuk", "005/087/Kel-MKS/2026", today, "Kelurahan Mekarsari", "Pemutakhiran Data Kependudukan & Lansia", "Dimohon setiap RT menyerahkan rekap jumlah KK, warga tetap/kontrak, serta daftar lansia tinggal sendiri.", today);
  await db.run(insertArsipSql, "Keluar", `001/SP-RT003/RW005/XII/${new Date().getFullYear()}`, today, "H. Suryono", "Surat Keterangan Domisili", "Untuk keperluan administrasi bank pensiun Taspen.", today);

  await db.run(
    `INSERT INTO notulen_rapat (
      judul_rapat, tanggal, waktu, lokasi, pimpinan_rapat, jumlah_hadir,
      agenda, pembahasan, keputusan, tindak_lanjut, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    "Rapat Koordinasi Pengurus & Layanan Warga Lansia",
    today,
    "19.30 - 21.00 WIB",
    "Rumah Bpk. H. Suryono (Jl. Melati No. 01)",
    "Bpk. H. Suryono (Ketua RT 03)",
    14,
    "1. Perkenalan Sekretaris RT baru\n2. Pendataan ulang warga lansia tinggal sendiri\n3. Kemudahan layanan surat pengantar antar-rumah\n4. Transparansi kas & iuran bulanan",
    "Sebagian besar warga RT 03 sudah berusia di atas 60 tahun dan kurang terbiasa memakai aplikasi yang rumit. Disepakati bahwa portal warga harus tanpa login, berhuruf besar, dan selalu menyediakan tombol WhatsApp langsung ke Sekretaris. Untuk warga sepuh yang kesulitan jalan, surat pengantar akan dibantu diantar langsung.",
    "1. Mengaktifkan web portal SiRT ramah lansia.\n2. Mendata nomor HP anak/keluarga darurat setiap warga lansia.\n3. Mengadakan Posyandu Lansia rutin setiap tanggal 10 pagi.\n4. Menetapkan iuran kas bulanan tetap Rp 35.000/KK.",
    "- Sekretaris RT melengkapi buku induk warga & kontak darurat dalam 2 minggu.\n- Bendahara melaporkan saldo kas tiap akhir bulan di grup WA dan portal warga.\n- Ketua RT berkoordinasi dengan Puskesmas untuk jadwal cek kesehatan lansia.",
    today
  );

  const insertPengumumanSql = `
    INSERT INTO pengumuman_kegiatan (judul, kategori, tanggal_kegiatan, waktu, lokasi, isi, penting, aktif, gambar_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, '', ?)
  `;
  await db.run(insertPengumumanSql, "Posyandu Lansia & Cek Tensi / Gula Darah Gratis", "Posyandu Lansia", today, "08.00 - 11.00 WIB", "Balai RW 05 (Sebelah Mushola)", "Mengundang seluruh Bapak dan Ibu warga RT 03 untuk pemeriksaan kesehatan rutin gratis bersama petugas Puskesmas Mekarsari. Tersedia teh hangat dan bubur kacang hijau. Jangan lupa membawa KTP / kartu BPJS.", 1, today);
  await db.run(insertPengumumanSql, "Layanan Surat Pengantar Antar ke Rumah Khusus Warga Sepuh", "Pengumuman", today, "Senin - Minggu", "Lingkungan RT 03 / RW 05", "Bagi Bapak/Ibu lansia yang membutuhkan surat pengantar RT namun kesulitan berjalan atau bepergian, cukup kirim permintaan di halaman ini atau klik tombol WhatsApp Sekretaris. Pengurus siap membantu mengantarkan surat ke rumah.", 1, today);
  await db.run(insertPengumumanSql, "Kerja Bakti Ringan & Bersih Saluran Air", "Kerja Bakti", today, "07.00 - 09.00 WIB", "Sepanjang Jl. Melati & Jl. Kenanga", "Mengajak warga yang sehat dan berkesempatan untuk gotong royong ringan membersihkan daun kering dan selokan. Bapak/Ibu sepuh cukup mendukung doa atau hadir santai di pos kumpul.", 0, today);

  const insertKasSql = `
    INSERT INTO kas_transaksi (tanggal, jenis, kategori, nominal, keterangan, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  await db.run(insertKasSql, today, "Masuk", "Saldo Awal", 2450000, "Saldo awal serah terima bendahara RT sebelumnya", today);
  await db.run(insertKasSql, today, "Masuk", "Iuran Warga", 35000, `Iuran bulanan KK H. Suryono (${periode})`, today);
  await db.run(insertKasSql, today, "Masuk", "Iuran Warga", 35000, `Iuran bulanan KK Hj. Aminah (${periode})`, today);
  await db.run(insertKasSql, today, "Masuk", "Iuran Warga", 35000, `Iuran bulanan KK Bambang Hermawan (${periode})`, today);
  await db.run(insertKasSql, today, "Keluar", "Kebersihan & Keamanan", 150000, "Biaya angkut sampah & lampu jalan gang Melati", today);
  await db.run(insertKasSql, today, "Keluar", "Sosial / Lansia", 125000, "Konsumsi teh hangat & kue kegiatan Posyandu Lansia", today);

  const insertIuranSql = `
    INSERT INTO iuran_warga (kk_id, periode, nominal, status, tanggal_bayar)
    VALUES (?, ?, 35000, ?, ?)
  `;
  await db.run(insertIuranSql, kk1, periode, "Lunas", today);
  await db.run(insertIuranSql, kk2, periode, "Belum", "");
  await db.run(insertIuranSql, kk3, periode, "Lunas", today);
  await db.run(insertIuranSql, kk4, periode, "Lunas", today);
  await db.run(insertIuranSql, kk5, periode, "Belum", "");
}

async function initializeDb(): Promise<DbClient> {
  const client = isTursoMode() ? createTursoAdapter() : createLocalSqliteAdapter();
  await initSchema(client);
  await seedIfEmpty(client);
  await upgradeLegacyDummyProfil(client);
  await ensureAkunPengurus(client);
  await ensurePengumumanGambarColumn(client);
  globalForDb.__sirtDbClient = client;
  globalForDb.__sirtSchemaVersion = SCHEMA_VERSION;
  return client;
}

export async function getDb(): Promise<DbClient> {
  if (globalForDb.__sirtDbClient && globalForDb.__sirtSchemaVersion === SCHEMA_VERSION) {
    return globalForDb.__sirtDbClient;
  }
  if (!globalForDb.__sirtDbPromise) {
    globalForDb.__sirtDbPromise = initializeDb().catch((err) => {
      globalForDb.__sirtDbPromise = undefined;
      throw err;
    });
  }
  return globalForDb.__sirtDbPromise;
}

export async function getAkunPengurusByRole(
  role: "Sekretaris" | "Ketua" | "Bendahara"
): Promise<AkunPengurus | null> {
  const db = await getDb();
  const row = await db.get<AkunPengurus>("SELECT * FROM akun_pengurus WHERE role = ?", role);
  return row ? toPlain(row) : null;
}

export async function updatePasswordPengurus(
  role: "Sekretaris" | "Ketua" | "Bendahara",
  newPasswordHash: string
): Promise<void> {
  const db = await getDb();
  await db.run(
    "UPDATE akun_pengurus SET password_hash = ?, updated_at = ? WHERE role = ?",
    newPasswordHash,
    new Date().toISOString(),
    role
  );
}

export async function catatLog(entry: {
  username: string;
  role: string;
  aksi: string;
  modul: string;
  deskripsi: string;
  request?: Request;
  ip?: string;
  userAgent?: string;
}): Promise<void> {
  try {
    const db = await getDb();
    const forwarded = entry.request?.headers.get("x-forwarded-for");
    const ip =
      forwarded?.split(",")[0]?.trim() ||
      entry.request?.headers.get("x-real-ip")?.trim() ||
      entry.ip ||
      "localhost";
    const rawUa = entry.request?.headers.get("user-agent") || entry.userAgent || "";
    const ua = rawUa.slice(0, 160);
    const waktu = new Date().toISOString();

    await db.run(
      `INSERT INTO log_aktivitas (waktu, username, role, aksi, modul, deskripsi, ip_address, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      waktu,
      entry.username || "-",
      entry.role || "Tidak Dikenal",
      entry.aksi,
      entry.modul,
      entry.deskripsi,
      ip,
      ua
    );
  } catch (err) {
    console.error("catatLog error:", err);
  }
}

export async function getProfilRT(includePassword = false): Promise<ProfilRT> {
  const db = await getDb();
  const row = await db.get<ProfilRT>("SELECT * FROM profil_rt WHERE id = 1");
  if (!row) {
    throw new Error("Profil RT tidak ditemukan.");
  }
  const plain = toPlain(row);
  if (!includePassword) {
    const { password_pengurus: _ignored, ...safe } = plain;
    void _ignored;
    return safe;
  }
  return plain;
}

export async function getPendingSuratCount(): Promise<number> {
  const db = await getDb();
  const row = await db.get<{ total: number }>(
    "SELECT COUNT(*) as total FROM surat_pengantar WHERE status = 'Menunggu'"
  );
  return Number(row?.total ?? 0);
}

export async function getKasSummary() {
  const db = await getDb();
  const rows = await db.all<{ jenis: string; total: number }>(
    "SELECT jenis, COALESCE(SUM(nominal), 0) as total FROM kas_transaksi GROUP BY jenis"
  );
  const masuk = Number(rows.find((r) => r.jenis === "Masuk")?.total ?? 0);
  const keluar = Number(rows.find((r) => r.jenis === "Keluar")?.total ?? 0);
  return {
    totalMasuk: masuk,
    totalKeluar: keluar,
    saldo: masuk - keluar,
  };
}

export async function saveMediaFile(
  filename: string,
  contentType: string,
  buffer: Buffer
): Promise<void> {
  const db = await getDb();
  await db.run(
    `INSERT OR REPLACE INTO media_files (filename, content_type, data_base64, created_at)
     VALUES (?, ?, ?, ?)`,
    filename,
    contentType,
    buffer.toString("base64"),
    new Date().toISOString()
  );
}

export async function getMediaFile(
  filename: string
): Promise<{ contentType: string; buffer: Buffer } | null> {
  const db = await getDb();
  const row = await db.get<{ content_type: string; data_base64: string }>(
    "SELECT content_type, data_base64 FROM media_files WHERE filename = ?",
    filename
  );
  if (!row) return null;
  return {
    contentType: row.content_type,
    buffer: Buffer.from(row.data_base64, "base64"),
  };
}

export async function deleteMediaFile(filename: string): Promise<void> {
  try {
    const db = await getDb();
    await db.run("DELETE FROM media_files WHERE filename = ?", filename);
  } catch (err) {
    console.error("deleteMediaFile error:", err);
  }
}

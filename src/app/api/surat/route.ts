import { NextResponse } from "next/server";
import { denyRoleAccess } from "@/lib/api-guard";
import { getPengurusSession } from "@/lib/auth";
import { catatLog, getDb, getProfilRT, SuratPengantar } from "@/lib/db";
import { PERMISSIONS } from "@/lib/permissions";
import { generateNomorSurat, getTodayISO } from "@/lib/utils";

export const runtime = "nodejs";

async function getNextUrutanSurat(): Promise<number> {
  const db = await getDb();
  const year = String(new Date().getFullYear());
  const row = await db.get<{ total: number }>(
    `SELECT COUNT(*) as total FROM surat_pengantar
     WHERE status = 'Disetujui' AND (tanggal_terbit LIKE ? OR nomor_surat LIKE ?)`,
    `${year}%`,
    `%/${year}`
  );
  return Number(row?.total ?? 0) + 1;
}

export async function GET() {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  const db = await getDb();
  const rows = await db.all<SuratPengantar>("SELECT * FROM surat_pengantar ORDER BY id DESC");
  return NextResponse.json({ data: rows });
}

export async function POST(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  if (!PERMISSIONS.suratManage(session.role)) {
    return denyRoleAccess(
      session,
      "Surat Pengantar",
      "menerbitkan surat pengantar",
      "Akses ditolak. Pembuatan surat pengantar hanya untuk Sekretaris & Ketua RT.",
      request
    );
  }
  try {
    const b = await request.json();
    const nama = String(b?.nama_pemohon || "").trim();
    const keperluan = String(b?.jenis_keperluan || "").trim();
    if (!nama || !keperluan) {
      return NextResponse.json(
        { error: "Nama pemohon dan keperluan surat wajib diisi." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const profil = await getProfilRT();
    const today = getTodayISO();
    const urutan = await getNextUrutanSurat();
    const nomorSurat =
      String(b?.nomor_surat || "").trim() ||
      generateNomorSurat(urutan, profil.nomor_rt, profil.nomor_rw, new Date());

    const result = await db.run(
      `INSERT INTO surat_pengantar (
        nomor_surat, warga_id, nik_pemohon, nama_pemohon, tempat_tgl_lahir,
        jenis_kelamin, agama, pekerjaan, alamat, no_wa, jenis_keperluan,
        keterangan_tambahan, status, tanggal_pengajuan, tanggal_terbit, sumber
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Disetujui', ?, ?, 'Pengurus')`,
      nomorSurat,
      b?.warga_id ? Number(b.warga_id) : null,
      String(b?.nik_pemohon || ""),
      nama,
      String(b?.tempat_tgl_lahir || ""),
      String(b?.jenis_kelamin || ""),
      String(b?.agama || "Islam"),
      String(b?.pekerjaan || ""),
      String(b?.alamat || ""),
      String(b?.no_wa || ""),
      keperluan,
      String(b?.keterangan_tambahan || ""),
      today,
      today
    );

    await db.run(
      `INSERT INTO arsip_surat (kategori, nomor_surat, tanggal_surat, pengirim_tujuan, perihal, ringkasan, created_at)
       VALUES ('Keluar', ?, ?, ?, ?, ?, ?)`,
      nomorSurat,
      today,
      nama,
      keperluan,
      String(b?.keterangan_tambahan || ""),
      today
    );

    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "TAMBAH",
      modul: "Surat Pengantar",
      deskripsi: `Menerbitkan surat pengantar ${nomorSurat} untuk ${nama} (${keperluan})`,
      request,
    });
    return NextResponse.json(
      { ok: true, id: result.lastInsertRowid, nomor_surat: nomorSurat },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create surat error:", err);
    return NextResponse.json({ error: "Gagal membuat surat pengantar." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  if (!PERMISSIONS.suratManage(session.role)) {
    return denyRoleAccess(
      session,
      "Surat Pengantar",
      "memproses status surat pengantar",
      "Akses ditolak. Persetujuan surat pengantar hanya untuk Sekretaris & Ketua RT.",
      request
    );
  }
  try {
    const b = await request.json();
    const id = Number(b?.id);
    const status = String(b?.status || "");
    if (!id || !["Menunggu", "Disetujui", "Ditolak"].includes(status)) {
      return NextResponse.json({ error: "Data status tidak valid." }, { status: 400 });
    }

    const db = await getDb();
    const existing = await db.get<SuratPengantar>(
      "SELECT * FROM surat_pengantar WHERE id = ?",
      id
    );
    if (!existing) {
      return NextResponse.json({ error: "Surat tidak ditemukan." }, { status: 404 });
    }

    const profil = await getProfilRT();
    const today = getTodayISO();
    let nomorSurat = String(b?.nomor_surat ?? existing.nomor_surat).trim();
    let tanggalTerbit = existing.tanggal_terbit;

    if (status === "Disetujui" && !nomorSurat) {
      nomorSurat = generateNomorSurat(
        await getNextUrutanSurat(),
        profil.nomor_rt,
        profil.nomor_rw,
        new Date()
      );
      tanggalTerbit = today;

      const existsArsip = await db.get(
        "SELECT id FROM arsip_surat WHERE nomor_surat = ?",
        nomorSurat
      );
      if (!existsArsip) {
        await db.run(
          `INSERT INTO arsip_surat (kategori, nomor_surat, tanggal_surat, pengirim_tujuan, perihal, ringkasan, created_at)
           VALUES ('Keluar', ?, ?, ?, ?, ?, ?)`,
          nomorSurat,
          today,
          String(b?.nama_pemohon ?? existing.nama_pemohon),
          String(b?.jenis_keperluan ?? existing.jenis_keperluan),
          String(b?.keterangan_tambahan ?? existing.keterangan_tambahan),
          today
        );
      }
    } else if (status === "Disetujui" && !tanggalTerbit) {
      tanggalTerbit = today;
    }

    await db.run(
      `UPDATE surat_pengantar SET
        status = ?,
        nomor_surat = ?,
        tanggal_terbit = ?,
        tempat_tgl_lahir = ?,
        jenis_kelamin = ?,
        agama = ?,
        pekerjaan = ?,
        alamat = ?,
        keterangan_tambahan = ?
       WHERE id = ?`,
      status,
      nomorSurat,
      tanggalTerbit,
      String(b?.tempat_tgl_lahir ?? existing.tempat_tgl_lahir),
      String(b?.jenis_kelamin ?? existing.jenis_kelamin),
      String(b?.agama ?? existing.agama),
      String(b?.pekerjaan ?? existing.pekerjaan),
      String(b?.alamat ?? existing.alamat),
      String(b?.keterangan_tambahan ?? existing.keterangan_tambahan),
      id
    );

    const aksiLog =
      status === "Disetujui" ? "SETUJUI" : status === "Ditolak" ? "TOLAK" : "UBAH";
    await catatLog({
      username: session.username,
      role: session.role,
      aksi: aksiLog,
      modul: "Surat Pengantar",
      deskripsi: `Mengubah status surat ${existing.nama_pemohon} menjadi ${status}${nomorSurat ? ` (${nomorSurat})` : ""}`,
      request,
    });
    return NextResponse.json({ ok: true, nomor_surat: nomorSurat });
  } catch (err) {
    console.error("Update surat error:", err);
    return NextResponse.json({ error: "Gagal memperbarui surat." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  if (!PERMISSIONS.suratDelete(session.role)) {
    return denyRoleAccess(
      session,
      "Surat Pengantar",
      "menghapus permanen surat pengantar",
      "Akses ditolak. Hapus permanen surat hanya untuk Sekretaris RT.",
      request
    );
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }
  const db = await getDb();
  const target = await db.get<{ nama_pemohon: string; nomor_surat: string }>(
    "SELECT nama_pemohon, nomor_surat FROM surat_pengantar WHERE id = ?",
    id
  );
  await db.run("DELETE FROM surat_pengantar WHERE id = ?", id);
  await catatLog({
    username: session.username,
    role: session.role,
    aksi: "HAPUS",
    modul: "Surat Pengantar",
    deskripsi: `Menghapus surat pengantar: ${target?.nama_pemohon || `ID #${id}`}${target?.nomor_surat ? ` (${target.nomor_surat})` : ""}`,
    request,
  });
  return NextResponse.json({ ok: true });
}

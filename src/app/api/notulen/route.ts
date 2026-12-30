import { NextResponse } from "next/server";
import { denyRoleAccess } from "@/lib/api-guard";
import { getPengurusSession } from "@/lib/auth";
import { catatLog, getDb, NotulenRapat } from "@/lib/db";
import { PERMISSIONS } from "@/lib/permissions";
import { getTodayISO } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET() {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  const db = await getDb();
  const rows = await db.all<NotulenRapat>(
    "SELECT * FROM notulen_rapat ORDER BY tanggal DESC, id DESC"
  );
  return NextResponse.json({ data: rows });
}

export async function POST(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  if (!PERMISSIONS.notulenManage(session.role)) {
    return denyRoleAccess(
      session,
      "Notulen Rapat",
      "mencatat notulen rapat",
      "Akses ditolak. Pencatatan notulen rapat hanya untuk Sekretaris & Ketua RT.",
      request
    );
  }
  try {
    const b = await request.json();
    const judul = String(b?.judul_rapat || "").trim();
    if (!judul) {
      return NextResponse.json({ error: "Judul rapat wajib diisi." }, { status: 400 });
    }
    const db = await getDb();
    const result = await db.run(
      `INSERT INTO notulen_rapat (
        judul_rapat, tanggal, waktu, lokasi, pimpinan_rapat, jumlah_hadir,
        agenda, pembahasan, keputusan, tindak_lanjut, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      judul,
      String(b?.tanggal || getTodayISO()),
      String(b?.waktu || ""),
      String(b?.lokasi || ""),
      String(b?.pimpinan_rapat || ""),
      Number(b?.jumlah_hadir || 0),
      String(b?.agenda || ""),
      String(b?.pembahasan || ""),
      String(b?.keputusan || ""),
      String(b?.tindak_lanjut || ""),
      getTodayISO()
    );
    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "TAMBAH",
      modul: "Notulen Rapat",
      deskripsi: `Menambahkan notulen rapat: ${judul}`,
      request,
    });
    return NextResponse.json({ ok: true, id: result.lastInsertRowid }, { status: 201 });
  } catch (err) {
    console.error("Notulen POST error:", err);
    return NextResponse.json({ error: "Gagal menyimpan notulen." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  if (!PERMISSIONS.notulenManage(session.role)) {
    return denyRoleAccess(
      session,
      "Notulen Rapat",
      "mengubah notulen rapat",
      "Akses ditolak. Perubahan notulen rapat hanya untuk Sekretaris & Ketua RT.",
      request
    );
  }
  try {
    const b = await request.json();
    const id = Number(b?.id);
    if (!id) {
      return NextResponse.json({ error: "ID notulen tidak valid." }, { status: 400 });
    }
    const db = await getDb();
    await db.run(
      `UPDATE notulen_rapat SET
        judul_rapat = ?, tanggal = ?, waktu = ?, lokasi = ?, pimpinan_rapat = ?,
        jumlah_hadir = ?, agenda = ?, pembahasan = ?, keputusan = ?, tindak_lanjut = ?
       WHERE id = ?`,
      String(b?.judul_rapat || "").trim(),
      String(b?.tanggal || getTodayISO()),
      String(b?.waktu || ""),
      String(b?.lokasi || ""),
      String(b?.pimpinan_rapat || ""),
      Number(b?.jumlah_hadir || 0),
      String(b?.agenda || ""),
      String(b?.pembahasan || ""),
      String(b?.keputusan || ""),
      String(b?.tindak_lanjut || ""),
      id
    );
    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "UBAH",
      modul: "Notulen Rapat",
      deskripsi: `Memperbarui notulen rapat: ${String(b?.judul_rapat || "").trim()} (ID #${id})`,
      request,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Notulen PUT error:", err);
    return NextResponse.json({ error: "Gagal memperbarui notulen." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  if (!PERMISSIONS.notulenDelete(session.role)) {
    return denyRoleAccess(
      session,
      "Notulen Rapat",
      "menghapus permanen notulen rapat",
      "Akses ditolak. Hapus notulen rapat hanya untuk Sekretaris RT.",
      request
    );
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }
  const db = await getDb();
  const target = await db.get<{ judul_rapat: string }>(
    "SELECT judul_rapat FROM notulen_rapat WHERE id = ?",
    id
  );
  await db.run("DELETE FROM notulen_rapat WHERE id = ?", id);
  await catatLog({
    username: session.username,
    role: session.role,
    aksi: "HAPUS",
    modul: "Notulen Rapat",
    deskripsi: `Menghapus notulen rapat: ${target?.judul_rapat || `ID #${id}`}`,
    request,
  });
  return NextResponse.json({ ok: true });
}

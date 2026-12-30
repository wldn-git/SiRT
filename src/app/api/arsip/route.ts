import { NextResponse } from "next/server";
import { denyRoleAccess } from "@/lib/api-guard";
import { getPengurusSession } from "@/lib/auth";
import { ArsipSurat, catatLog, getDb } from "@/lib/db";
import { PERMISSIONS } from "@/lib/permissions";
import { getTodayISO } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET() {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  const db = await getDb();
  const rows = await db.all<ArsipSurat>(
    "SELECT * FROM arsip_surat ORDER BY tanggal_surat DESC, id DESC"
  );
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
      "Arsip Surat",
      "menambahkan arsip surat",
      "Akses ditolak. Pengelolaan arsip surat hanya untuk Sekretaris & Ketua RT.",
      request
    );
  }
  try {
    const b = await request.json();
    const kategori = b?.kategori === "Keluar" ? "Keluar" : "Masuk";
    const nomorSurat = String(b?.nomor_surat || "").trim();
    const pengirim = String(b?.pengirim_tujuan || "").trim();
    const perihal = String(b?.perihal || "").trim();
    if (!nomorSurat || !pengirim || !perihal) {
      return NextResponse.json(
        { error: "Nomor surat, pengirim/tujuan, dan perihal wajib diisi." },
        { status: 400 }
      );
    }
    const db = await getDb();
    const result = await db.run(
      `INSERT INTO arsip_surat (kategori, nomor_surat, tanggal_surat, pengirim_tujuan, perihal, ringkasan, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      kategori,
      nomorSurat,
      String(b?.tanggal_surat || getTodayISO()),
      pengirim,
      perihal,
      String(b?.ringkasan || ""),
      getTodayISO()
    );
    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "TAMBAH",
      modul: "Arsip Surat",
      deskripsi: `Menambahkan arsip Surat ${kategori} (${nomorSurat}) - ${perihal}`,
      request,
    });
    return NextResponse.json({ ok: true, id: result.lastInsertRowid }, { status: 201 });
  } catch (err) {
    console.error("Arsip error:", err);
    return NextResponse.json({ error: "Gagal menyimpan arsip surat." }, { status: 500 });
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
      "Arsip Surat",
      "menghapus arsip surat",
      "Akses ditolak. Hapus arsip surat hanya untuk Sekretaris RT.",
      request
    );
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }
  const db = await getDb();
  const target = await db.get<{ nomor_surat: string; perihal: string }>(
    "SELECT nomor_surat, perihal FROM arsip_surat WHERE id = ?",
    id
  );
  await db.run("DELETE FROM arsip_surat WHERE id = ?", id);
  await catatLog({
    username: session.username,
    role: session.role,
    aksi: "HAPUS",
    modul: "Arsip Surat",
    deskripsi: `Menghapus arsip surat: ${target?.nomor_surat || `ID #${id}`}${target?.perihal ? ` (${target.perihal})` : ""}`,
    request,
  });
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { denyRoleAccess } from "@/lib/api-guard";
import { getPengurusSession } from "@/lib/auth";
import { catatLog, getDb, KartuKeluarga } from "@/lib/db";
import { PERMISSIONS } from "@/lib/permissions";
import { getTodayISO } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET() {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  const db = await getDb();
  const rows = await db.all<KartuKeluarga & { jumlah_anggota: number }>(
    `SELECT kk.*,
            (SELECT COUNT(*) FROM warga w WHERE w.kk_id = kk.id AND w.status_warga = 'Aktif') as jumlah_anggota
     FROM kartu_keluarga kk
     ORDER BY kk.kepala_keluarga ASC`
  );
  return NextResponse.json({ data: rows });
}

export async function POST(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  if (!PERMISSIONS.wargaEdit(session.role)) {
    return denyRoleAccess(
      session,
      "Kartu Keluarga",
      "menambahkan Kartu Keluarga",
      "Akses ditolak. Penambahan KK hanya untuk Sekretaris & Ketua RT.",
      request
    );
  }
  try {
    const b = await request.json();
    const noKk = String(b?.no_kk || "").trim();
    const kepala = String(b?.kepala_keluarga || "").trim();
    const alamat = String(b?.alamat || "").trim();
    if (!noKk || !kepala || !alamat) {
      return NextResponse.json(
        { error: "No. KK, Kepala Keluarga, dan Alamat wajib diisi." },
        { status: 400 }
      );
    }
    const db = await getDb();
    const result = await db.run(
      `INSERT INTO kartu_keluarga (no_kk, kepala_keluarga, alamat, no_rumah, status_hunian, catatan, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      noKk,
      kepala,
      alamat,
      String(b?.no_rumah || ""),
      ["Tetap", "Kontrak", "Kos"].includes(b?.status_hunian) ? b.status_hunian : "Tetap",
      String(b?.catatan || ""),
      getTodayISO()
    );
    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "TAMBAH",
      modul: "Kartu Keluarga",
      deskripsi: `Menambahkan KK baru: ${kepala} (No. KK: ${noKk})`,
      request,
    });
    return NextResponse.json({ ok: true, id: result.lastInsertRowid }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menambah KK.";
    if (msg.includes("UNIQUE")) {
      return NextResponse.json({ error: "No. KK sudah terdaftar." }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  if (!PERMISSIONS.wargaEdit(session.role)) {
    return denyRoleAccess(
      session,
      "Kartu Keluarga",
      "mengubah Kartu Keluarga",
      "Akses ditolak. Perubahan KK hanya untuk Sekretaris & Ketua RT.",
      request
    );
  }
  try {
    const b = await request.json();
    const id = Number(b?.id);
    if (!id) {
      return NextResponse.json({ error: "ID KK tidak valid." }, { status: 400 });
    }
    const db = await getDb();
    await db.run(
      `UPDATE kartu_keluarga SET
        no_kk = ?, kepala_keluarga = ?, alamat = ?, no_rumah = ?, status_hunian = ?, catatan = ?
       WHERE id = ?`,
      String(b?.no_kk || "").trim(),
      String(b?.kepala_keluarga || "").trim(),
      String(b?.alamat || "").trim(),
      String(b?.no_rumah || ""),
      ["Tetap", "Kontrak", "Kos"].includes(b?.status_hunian) ? b.status_hunian : "Tetap",
      String(b?.catatan || ""),
      id
    );
    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "UBAH",
      modul: "Kartu Keluarga",
      deskripsi: `Memperbarui data KK: ${String(b?.kepala_keluarga || "").trim()} (ID #${id})`,
      request,
    });
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui KK.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  if (!PERMISSIONS.wargaDelete(session.role)) {
    return denyRoleAccess(
      session,
      "Kartu Keluarga",
      "menghapus permanen Kartu Keluarga",
      "Akses ditolak. Hapus permanen KK hanya untuk Sekretaris RT.",
      request
    );
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "ID KK tidak valid." }, { status: 400 });
  }
  const db = await getDb();
  const target = await db.get<{ kepala_keluarga: string; no_kk: string }>(
    "SELECT kepala_keluarga, no_kk FROM kartu_keluarga WHERE id = ?",
    id
  );
  await db.run("DELETE FROM kartu_keluarga WHERE id = ?", id);
  await catatLog({
    username: session.username,
    role: session.role,
    aksi: "HAPUS",
    modul: "Kartu Keluarga",
    deskripsi: `Menghapus KK: ${target?.kepala_keluarga || `ID #${id}`}${target?.no_kk ? ` (No. KK: ${target.no_kk})` : ""}`,
    request,
  });
  return NextResponse.json({ ok: true });
}

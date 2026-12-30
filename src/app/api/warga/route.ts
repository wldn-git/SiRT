import { NextResponse } from "next/server";
import { denyRoleAccess } from "@/lib/api-guard";
import { getPengurusSession } from "@/lib/auth";
import { catatLog, getDb, Warga } from "@/lib/db";
import { PERMISSIONS } from "@/lib/permissions";
import { getTodayISO } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET() {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  const db = await getDb();
  const rows = await db.all<Warga>(
    `SELECT w.*, kk.no_kk, kk.alamat, kk.no_rumah, kk.status_hunian
     FROM warga w
     LEFT JOIN kartu_keluarga kk ON w.kk_id = kk.id
     ORDER BY w.status_warga ASC, w.nama ASC`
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
      "Data Warga",
      "menambahkan data warga",
      "Akses ditolak. Penambahan data warga hanya untuk Sekretaris & Ketua RT.",
      request
    );
  }
  try {
    const b = await request.json();
    const nik = String(b?.nik || "").trim();
    const nama = String(b?.nama || "").trim();
    if (!nik || !nama) {
      return NextResponse.json({ error: "NIK dan Nama wajib diisi." }, { status: 400 });
    }
    const db = await getDb();
    const result = await db.run(
      `INSERT INTO warga (
        kk_id, nik, nama, jenis_kelamin, tempat_lahir, tanggal_lahir,
        agama, pekerjaan, status_kawin, hubungan_keluarga, no_wa,
        status_warga, kategori_rentan, kontak_keluarga_darurat, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      b?.kk_id ? Number(b.kk_id) : null,
      nik,
      nama,
      b?.jenis_kelamin === "P" ? "P" : "L",
      String(b?.tempat_lahir || ""),
      String(b?.tanggal_lahir || ""),
      String(b?.agama || "Islam"),
      String(b?.pekerjaan || ""),
      String(b?.status_kawin || "Kawin"),
      String(b?.hubungan_keluarga || "Anggota"),
      String(b?.no_wa || ""),
      String(b?.status_warga || "Aktif"),
      String(b?.kategori_rentan || ""),
      String(b?.kontak_keluarga_darurat || ""),
      getTodayISO()
    );
    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "TAMBAH",
      modul: "Data Warga",
      deskripsi: `Menambahkan warga baru: ${nama} (NIK: ${nik})`,
      request,
    });
    return NextResponse.json({ ok: true, id: result.lastInsertRowid }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan data warga.";
    if (msg.includes("UNIQUE")) {
      return NextResponse.json({ error: "NIK tersebut sudah terdaftar." }, { status: 409 });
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
      "Data Warga",
      "mengubah data warga",
      "Akses ditolak. Perubahan data warga hanya untuk Sekretaris & Ketua RT.",
      request
    );
  }
  try {
    const b = await request.json();
    const id = Number(b?.id);
    if (!id) {
      return NextResponse.json({ error: "ID warga tidak valid." }, { status: 400 });
    }
    const db = await getDb();
    await db.run(
      `UPDATE warga SET
        kk_id = ?, nik = ?, nama = ?, jenis_kelamin = ?, tempat_lahir = ?,
        tanggal_lahir = ?, agama = ?, pekerjaan = ?, status_kawin = ?,
        hubungan_keluarga = ?, no_wa = ?, status_warga = ?,
        kategori_rentan = ?, kontak_keluarga_darurat = ?
       WHERE id = ?`,
      b?.kk_id ? Number(b.kk_id) : null,
      String(b?.nik || "").trim(),
      String(b?.nama || "").trim(),
      b?.jenis_kelamin === "P" ? "P" : "L",
      String(b?.tempat_lahir || ""),
      String(b?.tanggal_lahir || ""),
      String(b?.agama || "Islam"),
      String(b?.pekerjaan || ""),
      String(b?.status_kawin || "Kawin"),
      String(b?.hubungan_keluarga || "Anggota"),
      String(b?.no_wa || ""),
      String(b?.status_warga || "Aktif"),
      String(b?.kategori_rentan || ""),
      String(b?.kontak_keluarga_darurat || ""),
      id
    );
    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "UBAH",
      modul: "Data Warga",
      deskripsi: `Memperbarui data warga: ${String(b?.nama || "").trim()} (ID #${id})`,
      request,
    });
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui warga.";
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
      "Data Warga",
      "menghapus permanen data warga",
      "Akses ditolak. Hapus permanen data warga hanya untuk Sekretaris RT.",
      request
    );
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }
  const db = await getDb();
  const target = await db.get<{ nama: string; nik: string }>(
    "SELECT nama, nik FROM warga WHERE id = ?",
    id
  );
  await db.run("DELETE FROM warga WHERE id = ?", id);
  await catatLog({
    username: session.username,
    role: session.role,
    aksi: "HAPUS",
    modul: "Data Warga",
    deskripsi: `Menghapus data warga: ${target?.nama || `ID #${id}`}${target?.nik ? ` (NIK: ${target.nik})` : ""}`,
    request,
  });
  return NextResponse.json({ ok: true });
}

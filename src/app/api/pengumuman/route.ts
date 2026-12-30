import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getPengurusSession } from "@/lib/auth";
import { catatLog, deleteMediaFile, getDb, PengumumanKegiatan } from "@/lib/db";
import { getTodayISO } from "@/lib/utils";

export const runtime = "nodejs";

const UPLOAD_PREFIX = "/api/uploads/pengumuman/";

function sanitizeGambarUrl(value: unknown): string {
  const url = String(value || "").trim();
  if (!url) return "";
  if (!url.startsWith(UPLOAD_PREFIX)) return "";
  const filename = url.slice(UPLOAD_PREFIX.length);
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return "";
  return url;
}

async function removeUploadedFile(gambarUrl?: string | null) {
  if (!gambarUrl || !gambarUrl.startsWith(UPLOAD_PREFIX)) return;
  const filename = gambarUrl.slice(UPLOAD_PREFIX.length);
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return;

  await deleteMediaFile(filename);

  const uploadDir = path.join(process.cwd(), "data", "uploads", "pengumuman");
  const filePath = path.join(uploadDir, filename);
  if (!path.resolve(filePath).startsWith(path.resolve(uploadDir) + path.sep)) return;
  try {
    fs.unlinkSync(filePath);
  } catch (err: unknown) {
    if ((err as { code?: string })?.code !== "ENOENT") {
      console.error("Gagal menghapus file gambar pengumuman:", err);
    }
  }
}

export async function GET() {
  const db = await getDb();
  const rows = await db.all<PengumumanKegiatan>(
    "SELECT * FROM pengumuman_kegiatan ORDER BY penting DESC, id DESC"
  );
  return NextResponse.json({ data: rows });
}

export async function POST(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  try {
    const b = await request.json();
    const judul = String(b?.judul || "").trim();
    const isi = String(b?.isi || "").trim();
    if (!judul || !isi) {
      return NextResponse.json({ error: "Judul dan isi pengumuman wajib diisi." }, { status: 400 });
    }
    const gambarUrl = sanitizeGambarUrl(b?.gambar_url);
    const db = await getDb();
    const result = await db.run(
      `INSERT INTO pengumuman_kegiatan (
        judul, kategori, tanggal_kegiatan, waktu, lokasi, isi, penting, aktif, gambar_url, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      judul,
      String(b?.kategori || "Pengumuman"),
      String(b?.tanggal_kegiatan || getTodayISO()),
      String(b?.waktu || ""),
      String(b?.lokasi || ""),
      isi,
      b?.penting ? 1 : 0,
      b?.aktif === false ? 0 : 1,
      gambarUrl,
      getTodayISO()
    );
    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "TAMBAH",
      modul: "Pengumuman",
      deskripsi: `Mempublikasikan pengumuman: ${judul}${gambarUrl ? " (dengan gambar)" : ""}`,
      request,
    });
    return NextResponse.json({ ok: true, id: result.lastInsertRowid }, { status: 201 });
  } catch (err) {
    console.error("Pengumuman POST error:", err);
    return NextResponse.json({ error: "Gagal menyimpan pengumuman." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  try {
    const b = await request.json();
    const id = Number(b?.id);
    if (!id) {
      return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
    }
    const db = await getDb();
    const existing = await db.get<{ gambar_url?: string }>(
      "SELECT gambar_url FROM pengumuman_kegiatan WHERE id = ?",
      id
    );
    const nextGambar =
      b?.gambar_url !== undefined
        ? sanitizeGambarUrl(b.gambar_url)
        : existing?.gambar_url || "";

    await db.run(
      `UPDATE pengumuman_kegiatan SET
        judul = ?, kategori = ?, tanggal_kegiatan = ?, waktu = ?, lokasi = ?,
        isi = ?, penting = ?, aktif = ?, gambar_url = ?
       WHERE id = ?`,
      String(b?.judul || "").trim(),
      String(b?.kategori || "Pengumuman"),
      String(b?.tanggal_kegiatan || getTodayISO()),
      String(b?.waktu || ""),
      String(b?.lokasi || ""),
      String(b?.isi || "").trim(),
      b?.penting ? 1 : 0,
      b?.aktif === false || b?.aktif === 0 ? 0 : 1,
      nextGambar,
      id
    );
    if (existing?.gambar_url && existing.gambar_url !== nextGambar) {
      await removeUploadedFile(existing.gambar_url);
    }
    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "UBAH",
      modul: "Pengumuman",
      deskripsi: `Memperbarui pengumuman: ${String(b?.judul || "").trim()} (ID #${id})${nextGambar ? " (dengan gambar)" : ""}`,
      request,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Pengumuman PUT error:", err);
    return NextResponse.json({ error: "Gagal memperbarui pengumuman." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "ID tidak valid." }, { status: 400 });
  }
  const db = await getDb();
  const target = await db.get<{ judul: string; gambar_url?: string }>(
    "SELECT judul, gambar_url FROM pengumuman_kegiatan WHERE id = ?",
    id
  );
  await db.run("DELETE FROM pengumuman_kegiatan WHERE id = ?", id);
  await removeUploadedFile(target?.gambar_url);
  await catatLog({
    username: session.username,
    role: session.role,
    aksi: "HAPUS",
    modul: "Pengumuman",
    deskripsi: `Menghapus pengumuman: ${target?.judul || `ID #${id}`}${target?.gambar_url ? " (beserta gambar)" : ""}`,
    request,
  });
  return NextResponse.json({ ok: true });
}

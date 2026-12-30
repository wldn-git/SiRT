import { NextResponse } from "next/server";
import { denyRoleAccess } from "@/lib/api-guard";
import { getPengurusSession } from "@/lib/auth";
import { catatLog, getDb, MutasiWarga } from "@/lib/db";
import { PERMISSIONS } from "@/lib/permissions";
import { getTodayISO } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET() {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  const db = await getDb();
  const rows = await db.all<MutasiWarga>(
    "SELECT * FROM mutasi_warga ORDER BY tanggal_mutasi DESC, id DESC"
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
      "Mutasi Warga",
      "mencatat mutasi warga",
      "Akses ditolak. Pencatatan mutasi warga hanya untuk Sekretaris & Ketua RT.",
      request
    );
  }
  try {
    const b = await request.json();
    const nama = String(b?.nama_warga || "").trim();
    const jenis = String(b?.jenis_mutasi || "");
    const tanggal = String(b?.tanggal_mutasi || getTodayISO());
    if (!nama || !["Masuk", "Keluar", "Lahir", "Meninggal"].includes(jenis)) {
      return NextResponse.json(
        { error: "Nama warga dan jenis mutasi valid wajib diisi." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const wargaId = b?.warga_id ? Number(b.warga_id) : null;

    const result = await db.run(
      `INSERT INTO mutasi_warga (warga_id, nama_warga, nik, jenis_mutasi, tanggal_mutasi, keterangan, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      wargaId,
      nama,
      String(b?.nik || ""),
      jenis,
      tanggal,
      String(b?.keterangan || ""),
      getTodayISO()
    );

    if (wargaId && (jenis === "Keluar" || jenis === "Meninggal")) {
      const nextStatus = jenis === "Keluar" ? "Pindah" : "Meninggal";
      await db.run("UPDATE warga SET status_warga = ? WHERE id = ?", nextStatus, wargaId);
    }

    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "TAMBAH",
      modul: "Mutasi Warga",
      deskripsi: `Mencatat mutasi "${jenis}" untuk warga: ${nama}`,
      request,
    });
    return NextResponse.json({ ok: true, id: result.lastInsertRowid }, { status: 201 });
  } catch (err) {
    console.error("Mutasi error:", err);
    return NextResponse.json({ error: "Gagal mencatat mutasi warga." }, { status: 500 });
  }
}

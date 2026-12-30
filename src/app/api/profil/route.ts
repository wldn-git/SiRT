import { NextResponse } from "next/server";
import { denyRoleAccess } from "@/lib/api-guard";
import { getPengurusSession } from "@/lib/auth";
import { catatLog, getDb, getProfilRT } from "@/lib/db";
import { PERMISSIONS } from "@/lib/permissions";

export const runtime = "nodejs";

export async function GET() {
  const profil = await getProfilRT(false);
  const session = await getPengurusSession();
  return NextResponse.json({ data: profil, currentRole: session?.role ?? null });
}

export async function PUT(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  if (!PERMISSIONS.profilEdit(session.role)) {
    return denyRoleAccess(
      session,
      "Pengaturan RT",
      "mengubah profil RT",
      "Akses ditolak. Perubahan profil RT hanya untuk Sekretaris & Ketua RT.",
      request
    );
  }
  try {
    const b = await request.json();
    const db = await getDb();
    const current = await getProfilRT(false);

    await db.run(
      `UPDATE profil_rt SET
        nomor_rt = ?, nomor_rw = ?, nama_lingkungan = ?, kelurahan = ?,
        kecamatan = ?, kota = ?, provinsi = ?, kode_pos = ?,
        nama_ketua_rt = ?, nama_sekretaris = ?, nama_bendahara = ?, nama_ketua_rw = ?,
        wa_sekretaris = ?, wa_ketua = ?, wa_darurat = ?,
        iuran_bulanan = ?
       WHERE id = 1`,
      String(b?.nomor_rt ?? current.nomor_rt).trim(),
      String(b?.nomor_rw ?? current.nomor_rw).trim(),
      String(b?.nama_lingkungan ?? current.nama_lingkungan).trim(),
      String(b?.kelurahan ?? current.kelurahan).trim(),
      String(b?.kecamatan ?? current.kecamatan).trim(),
      String(b?.kota ?? current.kota).trim(),
      String(b?.provinsi ?? current.provinsi).trim(),
      String(b?.kode_pos ?? current.kode_pos).trim(),
      String(b?.nama_ketua_rt ?? current.nama_ketua_rt).trim(),
      String(b?.nama_sekretaris ?? current.nama_sekretaris).trim(),
      String(b?.nama_bendahara ?? current.nama_bendahara).trim(),
      String(b?.nama_ketua_rw ?? current.nama_ketua_rw).trim(),
      String(b?.wa_sekretaris ?? current.wa_sekretaris).trim(),
      String(b?.wa_ketua ?? current.wa_ketua).trim(),
      String(b?.wa_darurat ?? current.wa_darurat).trim(),
      Number(b?.iuran_bulanan ?? current.iuran_bulanan) || 35000
    );

    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "UBAH",
      modul: "Pengaturan RT",
      deskripsi: "Memperbarui pengaturan profil RT",
      request,
    });

    return NextResponse.json({
      ok: true,
    });
  } catch (err) {
    console.error("Profil PUT error:", err);
    return NextResponse.json({ error: "Gagal menyimpan profil RT." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { denyRoleAccess } from "@/lib/api-guard";
import { getPengurusSession } from "@/lib/auth";
import {
  catatLog,
  getDb,
  getKasSummary,
  getProfilRT,
  IuranWarga,
  KartuKeluarga,
  KasTransaksi,
} from "@/lib/db";
import { PERMISSIONS } from "@/lib/permissions";
import { formatRupiah, getCurrentPeriode, getTodayISO } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const periode = searchParams.get("periode") || getCurrentPeriode();
  const db = await getDb();
  const profil = await getProfilRT();
  const summary = await getKasSummary();

  const kas = await db.all<KasTransaksi>(
    "SELECT * FROM kas_transaksi ORDER BY tanggal DESC, id DESC"
  );

  const kks = await db.all<KartuKeluarga & { no_wa_kontak?: string }>(
    `SELECT kk.*,
            (SELECT w.no_wa FROM warga w WHERE w.kk_id = kk.id AND w.no_wa != '' ORDER BY CASE WHEN w.hubungan_keluarga = 'Kepala Keluarga' THEN 0 ELSE 1 END LIMIT 1) as no_wa_kontak
     FROM kartu_keluarga kk
     ORDER BY kk.kepala_keluarga ASC`
  );

  const iuranRows = await db.all<IuranWarga>(
    "SELECT * FROM iuran_warga WHERE periode = ?",
    periode
  );

  const iuranMap = new Map(iuranRows.map((r) => [r.kk_id, r]));
  const daftarIuran = kks.map((kk) => {
    const rec = iuranMap.get(kk.id);
    return {
      kk_id: kk.id,
      no_kk: kk.no_kk,
      kepala_keluarga: kk.kepala_keluarga,
      alamat: kk.alamat,
      status_hunian: kk.status_hunian,
      no_wa_kontak: kk.no_wa_kontak || "",
      periode,
      nominal: rec?.nominal ?? profil.iuran_bulanan,
      status: rec?.status ?? "Belum",
      tanggal_bayar: rec?.tanggal_bayar ?? "",
    };
  });

  return NextResponse.json({
    summary,
    iuran_default: profil.iuran_bulanan,
    periode,
    kas,
    iuran: daftarIuran,
  });
}

export async function POST(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  if (!PERMISSIONS.keuanganManage(session.role)) {
    return denyRoleAccess(
      session,
      "Keuangan",
      "mencatat/mengubah transaksi kas atau iuran",
      "Akses ditolak. Pencatatan Kas RT & Iuran Bulanan hanya dikelola oleh Bendahara RT.",
      request
    );
  }
  try {
    const b = await request.json();
    const db = await getDb();
    const today = getTodayISO();

    if (b?.action === "toggle_iuran") {
      const kkId = Number(b?.kk_id);
      const periode = String(b?.periode || getCurrentPeriode());
      const status = b?.status === "Lunas" ? "Lunas" : "Belum";
      const profil = await getProfilRT();
      const nominal = Number(b?.nominal || profil.iuran_bulanan || 35000);
      const autoKas = b?.auto_kas !== false;

      if (!kkId) {
        return NextResponse.json({ error: "KK tidak valid." }, { status: 400 });
      }

      const prev = await db.get<IuranWarga>(
        "SELECT * FROM iuran_warga WHERE kk_id = ? AND periode = ?",
        kkId,
        periode
      );

      await db.run(
        `INSERT INTO iuran_warga (kk_id, periode, nominal, status, tanggal_bayar)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(kk_id, periode) DO UPDATE SET
           nominal = excluded.nominal,
           status = excluded.status,
           tanggal_bayar = excluded.tanggal_bayar`,
        kkId,
        periode,
        nominal,
        status,
        status === "Lunas" ? today : ""
      );

      const kkInfo = await db.get<{ kepala_keluarga: string }>(
        "SELECT kepala_keluarga FROM kartu_keluarga WHERE id = ?",
        kkId
      );
      if (autoKas && status === "Lunas" && prev?.status !== "Lunas") {
        await db.run(
          `INSERT INTO kas_transaksi (tanggal, jenis, kategori, nominal, keterangan, created_at)
           VALUES (?, 'Masuk', 'Iuran Warga', ?, ?, ?)`,
          today,
          nominal,
          `Iuran bulanan KK ${kkInfo?.kepala_keluarga || ""} (${periode})`,
          today
        );
      }

      await catatLog({
        username: session.username,
        role: session.role,
        aksi: "IURAN",
        modul: "Keuangan",
        deskripsi: `Mengubah iuran KK ${kkInfo?.kepala_keluarga || `#${kkId}`} periode ${periode} menjadi ${status} (${formatRupiah(nominal)})`,
        request,
      });

      return NextResponse.json({ ok: true });
    }

    const jenis = b?.jenis === "Keluar" ? "Keluar" : "Masuk";
    const nominal = Number(b?.nominal || 0);
    const kategori = String(b?.kategori || "Operasional RT").trim();
    if (!nominal || nominal <= 0) {
      return NextResponse.json({ error: "Nominal harus lebih dari 0." }, { status: 400 });
    }
    const result = await db.run(
      `INSERT INTO kas_transaksi (tanggal, jenis, kategori, nominal, keterangan, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      String(b?.tanggal || today),
      jenis,
      kategori,
      Math.round(nominal),
      String(b?.keterangan || ""),
      today
    );
    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "TAMBAH",
      modul: "Keuangan",
      deskripsi: `Mencatat kas ${jenis} (${kategori}): ${formatRupiah(Math.round(nominal))}${b?.keterangan ? ` — ${String(b.keterangan)}` : ""}`,
      request,
    });
    return NextResponse.json({ ok: true, id: result.lastInsertRowid }, { status: 201 });
  } catch (err) {
    console.error("Keuangan POST error:", err);
    return NextResponse.json({ error: "Gagal menyimpan data keuangan." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  if (!PERMISSIONS.keuanganManage(session.role)) {
    return denyRoleAccess(
      session,
      "Keuangan",
      "menghapus transaksi kas",
      "Akses ditolak. Hapus transaksi Kas RT hanya dikelola oleh Bendahara RT.",
      request
    );
  }
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (!id) {
    return NextResponse.json({ error: "ID transaksi tidak valid." }, { status: 400 });
  }
  const db = await getDb();
  const target = await db.get<KasTransaksi>(
    "SELECT jenis, kategori, nominal, keterangan FROM kas_transaksi WHERE id = ?",
    id
  );
  await db.run("DELETE FROM kas_transaksi WHERE id = ?", id);
  await catatLog({
    username: session.username,
    role: session.role,
    aksi: "HAPUS",
    modul: "Keuangan",
    deskripsi: target
      ? `Menghapus transaksi kas ${target.jenis} (${target.kategori}): ${formatRupiah(target.nominal)}${target.keterangan ? ` — ${target.keterangan}` : ""}`
      : `Menghapus transaksi kas ID #${id}`,
    request,
  });
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { getDb, getProfilRT, SuratPengantar, Warga } from "@/lib/db";
import { formatTanggalIndo, getTodayISO } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim();
    if (!q || q.length < 2) {
      return NextResponse.json(
        { error: "Masukkan minimal 2 huruf nama, nomor HP, atau NIK Anda." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const like = `%${q}%`;
    const rows = await db.all<Partial<SuratPengantar>>(
      `SELECT id, nomor_surat, nama_pemohon, jenis_keperluan, status, tanggal_pengajuan, tanggal_terbit, keterangan_tambahan
       FROM surat_pengantar
       WHERE nama_pemohon LIKE ? OR nik_pemohon LIKE ? OR no_wa LIKE ?
       ORDER BY id DESC LIMIT 10`,
      like,
      like,
      like
    );

    return NextResponse.json({ data: rows });
  } catch (err) {
    console.error("Cek status surat error:", err);
    return NextResponse.json({ error: "Gagal memeriksa status surat." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const nama = String(body?.nama_pemohon || "").trim();
    const nik = String(body?.nik_pemohon || "").replace(/\D/g, "");
    const noWa = String(body?.no_wa || "").trim();
    const keperluan = String(body?.jenis_keperluan || "").trim();
    const keterangan = String(body?.keterangan_tambahan || "").trim();
    const alamatManual = String(body?.alamat || "").trim();

    if (!nama || !keperluan) {
      return NextResponse.json(
        { error: "Mohon lengkapi Nama Lengkap dan Keperluan Surat." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const profil = await getProfilRT();

    let matchedWarga: (Warga & { alamat?: string; no_rumah?: string }) | undefined;
    if (nik.length >= 6) {
      matchedWarga = await db.get<Warga & { alamat?: string; no_rumah?: string }>(
        `SELECT w.*, kk.alamat, kk.no_rumah
         FROM warga w
         LEFT JOIN kartu_keluarga kk ON w.kk_id = kk.id
         WHERE w.nik = ?`,
        nik
      );
    }

    const today = getTodayISO();
    const ttl = matchedWarga
      ? `${matchedWarga.tempat_lahir}, ${formatTanggalIndo(matchedWarga.tanggal_lahir)}`
      : "";
    const jk = matchedWarga
      ? matchedWarga.jenis_kelamin === "L"
        ? "Laki-laki"
        : "Perempuan"
      : "";
    const alamatFinal =
      alamatManual ||
      (matchedWarga?.alamat
        ? `${matchedWarga.alamat}, RT ${profil.nomor_rt} / RW ${profil.nomor_rw}`
        : `RT ${profil.nomor_rt} / RW ${profil.nomor_rw}`);

    const result = await db.run(
      `INSERT INTO surat_pengantar (
        nomor_surat, warga_id, nik_pemohon, nama_pemohon, tempat_tgl_lahir,
        jenis_kelamin, agama, pekerjaan, alamat, no_wa, jenis_keperluan,
        keterangan_tambahan, status, tanggal_pengajuan, tanggal_terbit, sumber
      ) VALUES ('', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Menunggu', ?, '', 'Warga')`,
      matchedWarga?.id ?? null,
      nik,
      nama,
      ttl,
      jk,
      matchedWarga?.agama || "Islam",
      matchedWarga?.pekerjaan || "",
      alamatFinal,
      noWa || matchedWarga?.no_wa || "",
      keperluan,
      keterangan,
      today
    );

    return NextResponse.json(
      {
        ok: true,
        id: result.lastInsertRowid,
        message: "Permohonan surat pengantar berhasil dikirim ke Sekretaris RT.",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Pengajuan surat error:", err);
    return NextResponse.json(
      { error: "Gagal mengirim permohonan surat." },
      { status: 500 }
    );
  }
}

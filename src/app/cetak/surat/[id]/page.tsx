import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import PrintToolbar from "@/components/PrintToolbar";
import { getPengurusSession } from "@/lib/auth";
import { catatLog, getDb, getProfilRT, SuratPengantar } from "@/lib/db";
import { PERMISSIONS } from "@/lib/permissions";
import { formatTanggalIndo } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function CetakSuratPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getPengurusSession();
  if (!session) {
    redirect("/login");
  }

  if (!PERMISSIONS.suratManage(session.role)) {
    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "AKSES_DITOLAK",
      modul: "Surat Pengantar",
      deskripsi: `${session.role} (${session.username}) mencoba membuka halaman cetak surat pengantar tanpa izin`,
    });
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
        <div className="max-w-md rounded-2xl border-2 border-amber-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <ShieldAlert className="h-8 w-8" />
          </div>
          <h1 className="text-lg font-extrabold text-slate-900">
            Cetak Surat Khusus Sekretaris &amp; Ketua RT
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Anda masuk sebagai <strong>{session.role}</strong>. Fitur cetak surat pengantar resmi hanya tersedia untuk Sekretaris RT dan Ketua RT (sebagai backup).
          </p>
          <Link
            href="/pengurus/surat"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali
          </Link>
        </div>
      </div>
    );
  }

  const { id } = await params;
  const db = await getDb();
  const surat = await db.get<SuratPengantar>(
    "SELECT * FROM surat_pengantar WHERE id = ?",
    Number(id)
  );

  if (!surat) {
    notFound();
  }

  const profil = await getProfilRT(false);

  return (
    <div className="min-h-screen bg-slate-200 pb-12">
      <PrintToolbar backHref="/pengurus/surat" />

      <div className="print-sheet doc-serif mx-auto mt-6 max-w-[210mm] rounded-lg border border-slate-300 bg-white px-[20mm] py-[18mm] text-[12pt] leading-relaxed text-black shadow-lg">
        {/* KOP SURAT RESMI RT */}
        <div className="grid grid-cols-[22mm_1fr_22mm] items-center gap-2 border-b-[3px] border-double border-black pb-3">
          <div className="flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-kab-bekasi.png"
              alt="Logo Kabupaten Bekasi"
              className="h-[21mm] w-auto object-contain"
            />
          </div>
          <div className="text-center">
            <div className="text-[13pt] font-bold uppercase tracking-wide">
              Rukun Tetangga {profil.nomor_rt} / Rukun Warga {profil.nomor_rw}
            </div>
            <div className="text-[12pt] font-bold uppercase">
              {profil.nama_lingkungan}
            </div>
            <div className="text-[10.5pt]">
              Kelurahan {profil.kelurahan}, Kecamatan {profil.kecamatan},{" "}
              {profil.kota}, {profil.provinsi} {profil.kode_pos}
            </div>
          </div>
          <div aria-hidden="true" />
        </div>

        {/* JUDUL & NOMOR */}
        <div className="mt-7 text-center">
          <h1 className="inline-block border-b-2 border-black text-[14pt] font-bold uppercase tracking-wider">
            Surat Pengantar
          </h1>
          <div className="mt-1 text-[11.5pt]">
            Nomor: {surat.nomor_surat || "....../SP-RT/RW/....../2026"}
          </div>
        </div>

        {/* PEMBUKA */}
        <p className="mt-7 text-justify indent-10">
          Yang bertanda tangan di bawah ini, Ketua RT {profil.nomor_rt} / RW{" "}
          {profil.nomor_rw} Kelurahan {profil.kelurahan}, Kecamatan{" "}
          {profil.kecamatan}, {profil.kota}, dengan ini menerangkan dengan
          sebenarnya bahwa:
        </p>

        {/* BIODATA */}
        <table className="mt-4 w-full text-[11.5pt]">
          <tbody>
            {[
              ["Nama Lengkap", surat.nama_pemohon],
              ["NIK", surat.nik_pemohon || "-"],
              ["Tempat, Tanggal Lahir", surat.tempat_tgl_lahir || "-"],
              ["Jenis Kelamin", surat.jenis_kelamin || "-"],
              ["Agama", surat.agama || "-"],
              ["Pekerjaan", surat.pekerjaan || "-"],
              ["Alamat", surat.alamat || `RT ${profil.nomor_rt} / RW ${profil.nomor_rw}`],
              ["Keperluan", surat.jenis_keperluan],
            ].map(([label, val]) => (
              <tr key={label}>
                <td className="w-[52mm] py-1 align-top">{label}</td>
                <td className="w-[5mm] py-1 align-top">:</td>
                <td className="py-1 align-top font-semibold">{val}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* PENUTUP */}
        <p className="mt-5 text-justify indent-10">
          Demikian Surat Pengantar ini dibuat dengan sebenarnya agar dapat
          dipergunakan sebagaimana mestinya. Atas perhatian dan kerja sama Bapak/Ibu
          kami ucapkan terima kasih.
        </p>

        {/* TANDA TANGAN */}
        <div className="mt-12 grid grid-cols-2 gap-8 text-center text-[11.5pt]">
          <div>
            <div>Mengetahui,</div>
            <div className="font-bold">
              Ketua RW {profil.nomor_rw}
            </div>
            <div className="h-24" />
            <div className="font-bold underline">{profil.nama_ketua_rw}</div>
          </div>
          <div>
            <div>
              {profil.kota.replace("Kota ", "")},{" "}
              {formatTanggalIndo(surat.tanggal_terbit || surat.tanggal_pengajuan)}
            </div>
            <div className="font-bold">
              Ketua RT {profil.nomor_rt}
            </div>
            <div className="h-24" />
            <div className="font-bold underline">{profil.nama_ketua_rt}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

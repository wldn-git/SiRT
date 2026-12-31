import { notFound, redirect } from "next/navigation";
import PrintToolbar from "@/components/PrintToolbar";
import { getPengurusSession } from "@/lib/auth";
import { getDb, getProfilRT, NotulenRapat } from "@/lib/db";
import { formatTanggalIndo } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function CetakNotulenPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getPengurusSession();
  if (!session) {
    redirect("/login");
  }

  const { id } = await params;
  const db = await getDb();
  const notulen = await db.get<NotulenRapat>(
    "SELECT * FROM notulen_rapat WHERE id = ?",
    Number(id)
  );

  if (!notulen) {
    notFound();
  }

  const profil = await getProfilRT(false);

  return (
    <div className="min-h-screen bg-slate-200 pb-12">
      <PrintToolbar backHref="/pengurus/notulen" />

      <div className="print-sheet doc-serif mx-auto mt-6 max-w-[210mm] rounded-lg border border-slate-300 bg-white px-[20mm] py-[18mm] text-[11.5pt] leading-relaxed text-black shadow-lg">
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
            <div className="text-[11.5pt] font-bold uppercase">
              {profil.nama_lingkungan}
            </div>
            <div className="text-[10.5pt]">
              Kelurahan {profil.kelurahan}, Kecamatan {profil.kecamatan},{" "}
              {profil.kota}
            </div>
          </div>
          <div aria-hidden="true" />
        </div>

        <div className="mt-6 text-center">
          <h1 className="inline-block border-b-2 border-black text-[13.5pt] font-bold uppercase tracking-wider">
            Notulen Rapat Warga
          </h1>
          <div className="mt-1 font-bold">{notulen.judul_rapat}</div>
        </div>

        <table className="mt-5 w-full text-[11pt]">
          <tbody>
            {[
              ["Hari / Tanggal", formatTanggalIndo(notulen.tanggal)],
              ["Waktu", notulen.waktu || "-"],
              ["Tempat", notulen.lokasi || "-"],
              ["Pimpinan Rapat", notulen.pimpinan_rapat || profil.nama_ketua_rt],
              ["Jumlah Hadir", `${notulen.jumlah_hadir || 0} orang`],
            ].map(([label, val]) => (
              <tr key={label}>
                <td className="w-[45mm] py-1">{label}</td>
                <td className="w-[5mm] py-1">:</td>
                <td className="py-1 font-semibold">{val}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-5 space-y-4">
          {[
            ["I. Agenda Rapat", notulen.agenda],
            ["II. Ringkasan Pembahasan", notulen.pembahasan],
            ["III. Keputusan Rapat", notulen.keputusan],
            ["IV. Tindak Lanjut", notulen.tindak_lanjut],
          ].map(([title, content]) => (
            <div key={title}>
              <h2 className="font-bold">{title}</h2>
              <p className="mt-1 whitespace-pre-line pl-5 text-justify">
                {content || "-"}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 grid grid-cols-2 gap-8 text-center text-[11pt]">
          <div>
            <div>Mengetahui,</div>
            <div className="font-bold">Ketua RT {profil.nomor_rt}</div>
            <div className="h-24" />
            <div className="font-bold underline">{profil.nama_ketua_rt}</div>
          </div>
          <div>
            <div>
              {profil.kota.replace("Kota ", "")},{" "}
              {formatTanggalIndo(notulen.tanggal)}
            </div>
            <div className="font-bold">Sekretaris RT {profil.nomor_rt}</div>
            <div className="h-24" />
            <div className="font-bold underline">{profil.nama_sekretaris}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

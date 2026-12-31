import Link from "next/link";
import {
  Users,
  HeartPulse,
  FileText,
  Wallet,
  BookOpen,
  Plus,
  NotebookPen,
  AlertTriangle,
  MessageCircle,
  ArrowRight,
  History,
  Megaphone,
} from "lucide-react";
import { getPengurusSession } from "@/lib/auth";
import {
  getDb,
  getKasSummary,
  getProfilRT,
  SuratPengantar,
  Warga,
} from "@/lib/db";
import { PERMISSIONS, type PengurusRole } from "@/lib/permissions";
import {
  buildWhatsAppUrl,
  formatRupiah,
  formatTanggalIndo,
  hitungUsia,
  isLansia,
} from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function PengurusDashboardPage() {
  const session = await getPengurusSession();
  const role: PengurusRole = session?.role ?? "Sekretaris";
  const canManageSurat = PERMISSIONS.suratManage(role);
  const db = await getDb();
  const profil = await getProfilRT(false);
  const kas = await getKasSummary();

  const totalKK = Number(
    (await db.get<{ c: number }>("SELECT COUNT(*) as c FROM kartu_keluarga"))?.c ?? 0
  );
  const wargaAktif = await db.all<Warga>(
    `SELECT w.*, kk.alamat
     FROM warga w
     LEFT JOIN kartu_keluarga kk ON w.kk_id = kk.id
     WHERE w.status_warga = 'Aktif'
     ORDER BY w.tanggal_lahir ASC`
  );

  const lansia = wargaAktif.filter((w) => isLansia(w.tanggal_lahir));
  const lansiaPerluPerhatian = wargaAktif.filter((w) =>
    ["Lansia Tinggal Sendiri", "Lansia Butuh Pendampingan", "Disabilitas"].includes(
      w.kategori_rentan
    )
  );

  const pendingSurat = await db.all<SuratPengantar>(
    "SELECT * FROM surat_pengantar WHERE status = 'Menunggu' ORDER BY id DESC LIMIT 5"
  );

  const totalPending = Number(
    (
      await db.get<{ c: number }>(
        "SELECT COUNT(*) as c FROM surat_pengantar WHERE status = 'Menunggu'"
      )
    )?.c ?? 0
  );

  const totalSuratTerbit = Number(
    (
      await db.get<{ c: number }>(
        "SELECT COUNT(*) as c FROM surat_pengantar WHERE status = 'Disetujui'"
      )
    )?.c ?? 0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-0.5 text-[11px] font-extrabold text-white">
            Peran Aktif: {role} RT
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Dashboard Pengurus RT {profil.nomor_rt} / RW {profil.nomor_rw}
          </h1>
          <p className="text-sm text-slate-600">
            {profil.nama_lingkungan} • Kelurahan {profil.kelurahan} •{" "}
            {profil.kota}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {role === "Sekretaris" && (
            <>
              <Link
                href="/pengurus/surat"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow hover:bg-emerald-800"
              >
                <Plus className="h-4 w-4" />
                Buat Surat Pengantar
              </Link>
              <Link
                href="/pengurus/log"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                <History className="h-4 w-4" />
                Log Aktivitas
              </Link>
            </>
          )}
          {role === "Ketua" && (
            <>
              <Link
                href="/pengurus/surat"
                className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-bold text-white shadow hover:bg-sky-800"
              >
                <FileText className="h-4 w-4" />
                Backup Surat Pengantar
              </Link>
              <Link
                href="/pengurus/notulen"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                <NotebookPen className="h-4 w-4" />
                Catat Notulen
              </Link>
            </>
          )}
          {role === "Bendahara" && (
            <>
              <Link
                href="/pengurus/keuangan"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white shadow hover:bg-emerald-800"
              >
                <Wallet className="h-4 w-4" />
                Kelola Kas &amp; Iuran
              </Link>
              <Link
                href="/pengurus/notulen"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50"
              >
                <Megaphone className="h-4 w-4" />
                Posting Pengumuman
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Warga Aktif / KK
            </span>
            <Users className="h-5 w-5 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-slate-900">
            {wargaAktif.length} Jiwa
          </div>
          <div className="mt-1 text-xs font-medium text-slate-600">
            {totalKK} Kartu Keluarga terdaftar
          </div>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-rose-800">
              Warga Lansia (≥60 Thn)
            </span>
            <HeartPulse className="h-5 w-5 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-rose-950">
            {lansia.length} Jiwa
          </div>
          <div className="mt-1 text-xs font-semibold text-rose-800">
            {lansiaPerluPerhatian.length} perlu pendampingan / tinggal sendiri
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-amber-800">
              Surat Menunggu
            </span>
            <FileText className="h-5 w-5 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-amber-950">
            {totalPending} Permohonan
          </div>
          <div className="mt-1 text-xs font-medium text-amber-900">
            {totalSuratTerbit} surat pengantar sudah terbit
          </div>
        </div>

        <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wide text-teal-800">
              Saldo Kas RT
            </span>
            <Wallet className="h-5 w-5 text-teal-700" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-teal-950">
            {formatRupiah(kas.saldo)}
          </div>
          <div className="mt-1 text-xs font-medium text-teal-800">
            Masuk {formatRupiah(kas.totalMasuk)}
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Pending Surat Queue */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">
              Antrean Permohonan Surat
            </h2>
            <Link
              href="/pengurus/surat"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
            >
              Kelola semua <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {pendingSurat.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-600">
              Semua permohonan surat pengantar sudah selesai diproses.
            </div>
          ) : (
            <div className="space-y-3">
              {pendingSurat.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">
                        {s.nama_pemohon}
                      </div>
                      <div className="text-sm text-slate-700">
                        {s.jenis_keperluan}
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        Masuk: {formatTanggalIndo(s.tanggal_pengajuan)}
                        {s.keterangan_tambahan
                          ? ` • "${s.keterangan_tambahan}"`
                          : ""}
                      </div>
                    </div>
                    <Link
                      href="/pengurus/surat"
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold ${
                        canManageSurat
                          ? "bg-emerald-700 text-white hover:bg-emerald-800"
                          : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {canManageSurat ? "Proses" : "Lihat"}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Elderly needing attention */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <AlertTriangle className="h-4 w-4 text-rose-600" />
              Warga Sepuh Perlu Perhatian Khusus
            </h2>
            <Link
              href="/pengurus/warga"
              className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
            >
              Data lengkap <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {lansiaPerluPerhatian.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-600">
              Belum ada warga yang ditandai perlu pendampingan khusus.
            </div>
          ) : (
            <div className="space-y-3">
              {lansiaPerluPerhatian.map((w) => (
                <div
                  key={w.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/40 p-3.5"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {w.nama}{" "}
                      <span className="text-xs font-semibold text-rose-700">
                        ({hitungUsia(w.tanggal_lahir)} thn)
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-rose-800">
                      {w.kategori_rentan} • {w.alamat || "-"}
                    </div>
                    {w.kontak_keluarga_darurat && (
                      <div className="mt-1 text-xs text-slate-600">
                        Kontak Keluarga: <strong>{w.kontak_keluarga_darurat}</strong>
                      </div>
                    )}
                  </div>
                  {(w.no_wa || w.kontak_keluarga_darurat) && (
                    <a
                      href={buildWhatsAppUrl(
                        w.no_wa || w.kontak_keluarga_darurat,
                        `Assalamualaikum, kami dari Pengurus RT ${profil.nomor_rt}/${profil.nomor_rw} ingin menanyakan kabar Bapak/Ibu ${w.nama}. Semoga sehat selalu.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-green-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-green-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Sapa
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Role-Specific Bottom Banner */}
      <section className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wide text-emerald-800">
              {role === "Bendahara"
                ? "Fokus Tugas Bendahara RT"
                : role === "Ketua"
                ? "Wewenang Pengawas & Backup Sekretaris"
                : "Panduan Belajar Sekretaris RT"}
            </div>
            <h3 className="mt-1 text-lg font-extrabold text-slate-900">
              {role === "Bendahara"
                ? "Pengelolaan Kas & Iuran Bulanan Satu Pintu"
                : role === "Ketua"
                ? "Siap Mengambil Alih Layanan Saat Sekretaris Berhalangan"
                : "Baru belajar jadi Sekretaris RT?"}
            </h3>
            <p className="mt-0.5 text-sm text-slate-700">
              {role === "Bendahara"
                ? "Hanya akun Bendahara yang dapat mencatat pemasukan, pengeluaran, dan checklist iuran warga. Anda juga dapat memposting pengumuman kegiatan atau berita duka kapan saja."
                : role === "Ketua"
                ? "Anda dapat membantu memproses & mencetak Surat Pengantar PDF, mencatat Data Warga/KK, Notulen Rapat, serta memposting Pengumuman jika Sekretaris sedang berhalangan. Keuangan dikelola khusus oleh Bendahara."
                : "Buka Buku Saku Sekretaris untuk melihat checklist tugas harian/bulanan, kamus syarat surat pengantar, tata penomoran surat resmi, dan template chat WhatsApp sopan untuk warga sepuh."}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            {role === "Bendahara" ? (
              <>
                <Link
                  href="/pengurus/petunjuk"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-sm font-bold text-emerald-900 hover:bg-emerald-50"
                >
                  <BookOpen className="h-4 w-4" />
                  Petunjuk Penggunaan
                </Link>
                <Link
                  href="/pengurus/keuangan"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
                >
                  <Wallet className="h-4 w-4" />
                  Buka Kas &amp; Iuran
                </Link>
              </>
            ) : role === "Ketua" ? (
              <>
                <Link
                  href="/pengurus/notulen"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-sm font-bold text-emerald-900 hover:bg-emerald-50"
                >
                  <NotebookPen className="h-4 w-4" />
                  Catat Notulen
                </Link>
                <Link
                  href="/pengurus/petunjuk"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
                >
                  <BookOpen className="h-4 w-4" />
                  Petunjuk Penggunaan
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/pengurus/notulen"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-sm font-bold text-emerald-900 hover:bg-emerald-50"
                >
                  <NotebookPen className="h-4 w-4" />
                  Catat Notulen
                </Link>
                <Link
                  href="/pengurus/buku-saku"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
                >
                  <BookOpen className="h-4 w-4" />
                  Buka Buku Saku
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

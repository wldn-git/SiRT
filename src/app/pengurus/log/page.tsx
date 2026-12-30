import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import LogAktivitasClient from "@/components/LogAktivitasClient";
import { getPengurusSession } from "@/lib/auth";
import { catatLog } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function LogAktivitasPage() {
  const session = await getPengurusSession();
  if (!session) {
    redirect("/login");
  }

  if (session.role !== "Sekretaris") {
    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "AKSES_DITOLAK",
      modul: "Log Aktivitas",
      deskripsi: `${session.role} (${session.username}) mencoba mengakses halaman /pengurus/log tanpa izin`,
    });

    return (
      <div className="mx-auto max-w-lg rounded-2xl border-2 border-rose-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h1 className="text-xl font-extrabold text-slate-900">
          Akses Ditolak — Khusus Sekretaris RT
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Halaman <strong>Log History Login &amp; Aktivitas</strong> hanya dapat
          diakses oleh akun <strong>Sekretaris RT</strong>. Percobaan akses ini
          telah dicatat.
        </p>
        <Link
          href="/pengurus"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  return <LogAktivitasClient />;
}

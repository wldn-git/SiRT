"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

export default function PrintToolbar({ backHref }: { backHref: string }) {
  return (
    <div className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 shadow-sm">
      <Link
        href={backHref}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-bold text-slate-800 hover:bg-slate-100"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali
      </Link>
      <div className="text-xs font-semibold text-slate-600 hidden sm:block">
        Pilih &ldquo;Save as PDF&rdquo; pada dialog cetak untuk menyimpan file PDF
      </div>
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white shadow hover:bg-emerald-800"
      >
        <Printer className="h-4 w-4" />
        Cetak / Simpan PDF
      </button>
    </div>
  );
}

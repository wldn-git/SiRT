"use client";

import React, { useEffect, useState } from "react";
import {
  Wallet,
  CheckCircle2,
  Clock,
  MessageCircle,
  Trash2,
  Plus,
} from "lucide-react";
import type { KasTransaksi, ProfilRT } from "@/lib/db";
import {
  buildWhatsAppUrl,
  formatPeriodeIndo,
  formatRupiah,
  formatTanggalIndo,
  getCurrentPeriode,
  getTodayISO,
} from "@/lib/utils";
import { usePengurusRole } from "@/components/PengurusRoleContext";
import RoleNoticeBanner from "@/components/RoleNoticeBanner";
import { PERMISSIONS } from "@/lib/permissions";

interface IuranItem {
  kk_id: number;
  no_kk: string;
  kepala_keluarga: string;
  alamat: string;
  status_hunian: string;
  no_wa_kontak: string;
  periode: string;
  nominal: number;
  status: "Lunas" | "Belum";
  tanggal_bayar: string;
}

export default function KeuanganPage() {
  const role = usePengurusRole();
  const canManage = PERMISSIONS.keuanganManage(role);
  const [tab, setTab] = useState<"iuran" | "kas">("iuran");
  const [periode, setPeriode] = useState(getCurrentPeriode());
  const [summary, setSummary] = useState({ totalMasuk: 0, totalKeluar: 0, saldo: 0 });
  const [iuranList, setIuranList] = useState<IuranItem[]>([]);
  const [kasList, setKasList] = useState<KasTransaksi[]>([]);
  const [defaultIuran, setDefaultIuran] = useState(35000);
  const [profil, setProfil] = useState<ProfilRT | null>(null);
  const [feedback, setFeedback] = useState("");

  const [kForm, setKForm] = useState({
    tanggal: getTodayISO(),
    jenis: "Masuk",
    kategori: "Iuran Warga",
    nominal: "",
    keterangan: "",
  });

  async function loadAll(targetPeriode = periode) {
    const [rk, rp] = await Promise.all([
      fetch(`/api/keuangan?periode=${encodeURIComponent(targetPeriode)}`),
      fetch("/api/profil"),
    ]);
    const [jk, jp] = await Promise.all([rk.json(), rp.json()]);
    setSummary(jk.summary || { totalMasuk: 0, totalKeluar: 0, saldo: 0 });
    setIuranList(jk.iuran || []);
    setKasList(jk.kas || []);
    setDefaultIuran(jk.iuran_default || 35000);
    setProfil(jp.data || null);
  }

  useEffect(() => {
    loadAll(periode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [periode]);

  function flash(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(""), 3500);
  }

  async function toggleIuran(item: IuranItem) {
    const nextStatus = item.status === "Lunas" ? "Belum" : "Lunas";
    await fetch("/api/keuangan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "toggle_iuran",
        kk_id: item.kk_id,
        periode,
        status: nextStatus,
        nominal: item.nominal || defaultIuran,
        auto_kas: true,
      }),
    });
    flash(
      nextStatus === "Lunas"
        ? `Iuran KK ${item.kepala_keluarga} ditandai Lunas & otomatis masuk Buku Kas!`
        : `Iuran KK ${item.kepala_keluarga} diubah menjadi Belum.`
    );
    await loadAll(periode);
  }

  async function submitKas(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/keuangan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tanggal: kForm.tanggal,
        jenis: kForm.jenis,
        kategori: kForm.kategori,
        nominal: Number(kForm.nominal),
        keterangan: kForm.keterangan,
      }),
    });
    if (!res.ok) {
      alert("Gagal menyimpan transaksi kas.");
      return;
    }
    setKForm({
      tanggal: getTodayISO(),
      jenis: "Masuk",
      kategori: "Iuran Warga",
      nominal: "",
      keterangan: "",
    });
    flash("Transaksi kas berhasil dicatat.");
    await loadAll(periode);
  }

  async function deleteKas(id: number) {
    if (!confirm("Hapus catatan transaksi kas ini?")) return;
    await fetch(`/api/keuangan?id=${id}`, { method: "DELETE" });
    await loadAll(periode);
  }

  const lunasCount = iuranList.filter((i) => i.status === "Lunas").length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Kas RT &amp; Iuran Bulanan Warga
        </h1>
        <p className="text-sm text-slate-600">
          Pencatatan bersama Bendahara &amp; Sekretaris agar keuangan RT selalu transparan di Portal Warga.
        </p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border-2 border-emerald-300 bg-emerald-50 p-4">
          <div className="text-xs font-bold uppercase text-emerald-800">Saldo Kas RT</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-950">
            {formatRupiah(summary.saldo)}
          </div>
        </div>
        <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4">
          <div className="text-xs font-bold uppercase text-sky-800">Total Masuk</div>
          <div className="mt-1 text-xl font-extrabold text-sky-950">
            {formatRupiah(summary.totalMasuk)}
          </div>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
          <div className="text-xs font-bold uppercase text-rose-800">Total Keluar</div>
          <div className="mt-1 text-xl font-extrabold text-rose-950">
            {formatRupiah(summary.totalKeluar)}
          </div>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          {feedback}
        </div>
      )}

      {canManage ? (
        <RoleNoticeBanner
          variant="owner"
          title="Otoritas Penuh — Khusus Bendahara RT"
          description="Hanya akun Bendahara RT yang dapat mencatat pemasukan/pengeluaran kas, menghapus salah input, dan menandai status lunas iuran warga."
        />
      ) : (
        <RoleNoticeBanner
          variant="readonly"
          title={`Mode Pantau (Lihat Saja) — Akun ${role} RT`}
          description="Pencatatan Kas RT & checklist iuran bulanan khusus dikelola oleh Bendahara RT agar keuangan satu pintu dan akuntabel. Anda tetap dapat memantau seluruh saldo dan riwayat transaksi."
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("iuran")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
              tab === "iuran"
                ? "bg-emerald-700 text-white shadow"
                : "bg-white text-slate-700 hover:bg-slate-200"
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            Checklist Iuran ({lunasCount}/{iuranList.length} Lunas)
          </button>
          <button
            type="button"
            onClick={() => setTab("kas")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
              tab === "kas"
                ? "bg-emerald-700 text-white shadow"
                : "bg-white text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Wallet className="h-4 w-4" />
            Buku Kas Masuk / Keluar
          </button>
        </div>

        {tab === "iuran" && (
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-600">Periode:</label>
            <input
              type="month"
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold"
            />
          </div>
        )}
      </div>

      {tab === "iuran" ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Kepala Keluarga</th>
                <th className="px-4 py-3">Alamat</th>
                <th className="px-4 py-3">Nominal</th>
                <th className="px-4 py-3">Status ({formatPeriodeIndo(periode)})</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {iuranList.map((item) => (
                <tr key={item.kk_id}>
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">
                      {item.kepala_keluarga}
                    </div>
                    <div className="text-xs text-slate-500">{item.status_hunian}</div>
                  </td>
                  <td className="px-4 py-3">{item.alamat}</td>
                  <td className="px-4 py-3 font-semibold">
                    {formatRupiah(item.nominal)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold ${
                        item.status === "Lunas"
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {item.status === "Lunas" ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <Clock className="h-3.5 w-3.5" />
                      )}
                      {item.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      {canManage ? (
                        <button
                          type="button"
                          onClick={() => toggleIuran(item)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                            item.status === "Lunas"
                              ? "border border-slate-300 bg-white text-slate-700"
                              : "bg-emerald-700 text-white hover:bg-emerald-800"
                          }`}
                        >
                          {item.status === "Lunas" ? "Batalkan" : "Tandai Lunas"}
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-slate-400">Lihat saja</span>
                      )}
                      {canManage && item.status !== "Lunas" && (
                        <a
                          href={buildWhatsAppUrl(
                            item.no_wa_kontak,
                            `Assalamualaikum Bapak/Ibu ${item.kepala_keluarga}, mohon izin mengingatkan dengan hormat terkait iuran kas bulanan RT ${profil?.nomor_rt || "004"}/${profil?.nomor_rw || "002"} periode ${formatPeriodeIndo(periode)} sebesar ${formatRupiah(item.nominal)}. Apabila sudah dititipkan, mohon abaikan pesan ini. Terima kasih.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl bg-green-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-green-700"
                          title="Kirim pengingat santun via WA"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WA
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
          {canManage && (
            <form
              onSubmit={submitKas}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
            >
              <h3 className="text-base font-extrabold text-slate-900">
                Catat Transaksi Kas Baru
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
                <input
                  type="date"
                  value={kForm.tanggal}
                  onChange={(e) => setKForm({ ...kForm, tanggal: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <select
                  value={kForm.jenis}
                  onChange={(e) => setKForm({ ...kForm, jenis: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="Masuk">Pemasukan</option>
                  <option value="Keluar">Pengeluaran</option>
                </select>
                <input
                  placeholder="Kategori (mis. Sosial/Lansia)"
                  value={kForm.kategori}
                  onChange={(e) => setKForm({ ...kForm, kategori: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  type="number"
                  min={1}
                  placeholder="Nominal (Rp)"
                  value={kForm.nominal}
                  onChange={(e) => setKForm({ ...kForm, nominal: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white"
                >
                  <Plus className="h-4 w-4" />
                  Simpan
                </button>
              </div>
              <input
                placeholder="Keterangan transaksi"
                value={kForm.keterangan}
                onChange={(e) => setKForm({ ...kForm, keterangan: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </form>
          )}

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Jenis &amp; Kategori</th>
                  <th className="px-4 py-3">Keterangan</th>
                  <th className="px-4 py-3 text-right">Nominal</th>
                  <th className="px-4 py-3 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {kasList.map((k) => (
                  <tr key={k.id}>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-600">
                      {formatTanggalIndo(k.tanggal)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                          k.jenis === "Masuk"
                            ? "bg-emerald-100 text-emerald-900"
                            : "bg-rose-100 text-rose-900"
                        }`}
                      >
                        {k.jenis}
                      </span>
                      <span className="ml-2 text-xs font-semibold text-slate-600">
                        {k.kategori}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-800">{k.keterangan || "-"}</td>
                    <td
                      className={`px-4 py-3 text-right font-extrabold ${
                        k.jenis === "Masuk" ? "text-emerald-800" : "text-rose-700"
                      }`}
                    >
                      {k.jenis === "Masuk" ? "+" : "-"}
                      {formatRupiah(k.nominal)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canManage ? (
                        <button
                          type="button"
                          onClick={() => deleteKas(k.id)}
                          className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

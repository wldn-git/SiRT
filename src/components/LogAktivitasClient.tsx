"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  History,
  RefreshCw,
  Download,
  Trash2,
  Search,
  ShieldAlert,
  UserCheck,
  Clock,
  Lock,
} from "lucide-react";
import type { LogAktivitas } from "@/lib/db";
import { escapeCsvCell, formatWaktuIndo, getTodayISO } from "@/lib/utils";

interface LogSummary {
  totalLog: number;
  loginGagal: number;
  aktivitasKetua: number;
  aktivitasBendahara: number;
  lastLogin: {
    Ketua: LogAktivitas | null;
    Bendahara: LogAktivitas | null;
    Sekretaris: LogAktivitas | null;
  };
}

const ROLE_FILTERS = ["Semua", "Ketua", "Bendahara", "Sekretaris", "Tidak Dikenal"];

function roleBadgeClass(role: string): string {
  switch (role) {
    case "Ketua":
      return "bg-sky-100 text-sky-900 border-sky-200";
    case "Bendahara":
      return "bg-amber-100 text-amber-900 border-amber-200";
    case "Sekretaris":
      return "bg-emerald-100 text-emerald-900 border-emerald-200";
    default:
      return "bg-rose-100 text-rose-900 border-rose-200";
  }
}

function aksiBadgeClass(aksi: string): string {
  switch (aksi) {
    case "LOGIN":
      return "bg-emerald-600 text-white";
    case "LOGOUT":
      return "bg-slate-600 text-white";
    case "LOGIN_GAGAL":
    case "AKSES_DITOLAK":
      return "bg-rose-600 text-white";
    case "HAPUS":
    case "TOLAK":
      return "bg-rose-100 text-rose-900 border border-rose-300";
    case "SETUJUI":
    case "TAMBAH":
    case "IURAN":
      return "bg-sky-100 text-sky-900 border border-sky-300";
    case "UBAH":
      return "bg-amber-100 text-amber-900 border border-amber-300";
    default:
      return "bg-slate-100 text-slate-800 border border-slate-300";
  }
}

function ringkasPerangkat(ua: string): string {
  if (!ua) return "-";
  if (/mobile|android|iphone|ipad/i.test(ua)) return "HP / Mobile";
  if (/windows/i.test(ua)) return "Windows PC";
  if (/macintosh|mac os/i.test(ua)) return "Mac";
  if (/linux/i.test(ua)) return "Linux";
  if (/powershell|curl/i.test(ua)) return "CLI / API";
  return ua.slice(0, 28);
}

export default function LogAktivitasClient() {
  const [logs, setLogs] = useState<LogAktivitas[]>([]);
  const [summary, setSummary] = useState<LogSummary>({
    totalLog: 0,
    loginGagal: 0,
    aktivitasKetua: 0,
    aktivitasBendahara: 0,
    lastLogin: { Ketua: null, Bendahara: null, Sekretaris: null },
  });
  const [modulOptions, setModulOptions] = useState<string[]>([]);
  const [aksiOptions, setAksiOptions] = useState<string[]>([]);
  const [roleFilter, setRoleFilter] = useState("Semua");
  const [modulFilter, setModulFilter] = useState("Semua");
  const [aksiFilter, setAksiFilter] = useState("Semua");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams();
      if (roleFilter !== "Semua") qs.set("role", roleFilter);
      if (modulFilter !== "Semua") qs.set("modul", modulFilter);
      if (aksiFilter !== "Semua") qs.set("aksi", aksiFilter);
      if (search.trim()) qs.set("q", search.trim());
      qs.set("limit", "250");

      const res = await fetch(`/api/log?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memuat log aktivitas.");
        return;
      }
      setLogs(json.data || []);
      if (json.summary) setSummary(json.summary);
      if (json.filters?.moduls) setModulOptions(json.filters.moduls);
      if (json.filters?.aksis) setAksiOptions(json.filters.aksis);
    } catch {
      setError("Koneksi bermasalah saat memuat log aktivitas.");
    } finally {
      setLoading(false);
    }
  }, [roleFilter, modulFilter, aksiFilter, search]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  function flash(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(""), 3500);
  }

  function exportCsv() {
    const header = ["Waktu (WIB)", "Username", "Peran", "Aksi", "Modul", "Deskripsi", "IP", "Perangkat"];
    const rows = logs.map((l) => [
      formatWaktuIndo(l.waktu),
      l.username,
      l.role,
      l.aksi,
      l.modul,
      l.deskripsi,
      l.ip_address,
      l.user_agent,
    ]);
    const csv = [header, ...rows].map((r) => r.map(escapeCsvCell).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `log-aktivitas-rt-${getTodayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function clearOldLogs(days: number) {
    if (!confirm(`Hapus riwayat log yang lebih lama dari ${days} hari?`)) return;
    const res = await fetch(`/api/log?days=${days}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Gagal membersihkan log.");
      return;
    }
    flash(`Berhasil menghapus ${json.deleted ?? 0} log lama (> ${days} hari).`);
    await loadLogs();
  }

  async function clearAllLogs() {
    if (!confirm("Yakin ingin menghapus SEMUA riwayat log aktivitas? Tindakan ini tetap akan mencatat bahwa Sekretaris membersihkan log.")) return;
    const res = await fetch(`/api/log?mode=all`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Gagal membersihkan log.");
      return;
    }
    flash("Seluruh riwayat log sebelumnya telah dibersihkan.");
    await loadLogs();
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-extrabold text-emerald-900">
            <Lock className="h-3.5 w-3.5" />
            KHUSUS SEKRETARIS RT
          </div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <History className="h-6 w-6 text-emerald-700" />
            Log History Login &amp; Aktivitas Pengurus
          </h1>
          <p className="text-sm text-slate-600">
            Pantau kapan Ketua, Bendahara, dan Sekretaris login, logout, maupun mengubah data di portal RT.
            Menu dan data ini tersembunyi serta diblokir dari akun Ketua &amp; Bendahara.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={loadLogs}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" />
            Muat Ulang
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={logs.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3.5 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Monitoring Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-sky-800">
            <span>Login Terakhir Ketua</span>
            <UserCheck className="h-4 w-4 text-sky-700" />
          </div>
          <div className="mt-2 text-sm font-extrabold text-sky-950">
            {summary.lastLogin.Ketua ? formatWaktuIndo(summary.lastLogin.Ketua.waktu) : "Belum pernah login"}
          </div>
          <div className="mt-1 text-xs font-medium text-sky-800">
            Total {summary.aktivitasKetua} aktivitas tercatat
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-amber-800">
            <span>Login Terakhir Bendahara</span>
            <UserCheck className="h-4 w-4 text-amber-700" />
          </div>
          <div className="mt-2 text-sm font-extrabold text-amber-950">
            {summary.lastLogin.Bendahara ? formatWaktuIndo(summary.lastLogin.Bendahara.waktu) : "Belum pernah login"}
          </div>
          <div className="mt-1 text-xs font-medium text-amber-800">
            Total {summary.aktivitasBendahara} aktivitas tercatat
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-emerald-800">
            <span>Login Terakhir Sekretaris</span>
            <Clock className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-sm font-extrabold text-emerald-950">
            {summary.lastLogin.Sekretaris ? formatWaktuIndo(summary.lastLogin.Sekretaris.waktu) : "Belum pernah login"}
          </div>
          <div className="mt-1 text-xs font-medium text-emerald-800">
            Total semua log: {summary.totalLog} baris
          </div>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-sm ${
            summary.loginGagal > 0
              ? "border-rose-300 bg-rose-50"
              : "border-slate-200 bg-white"
          }`}
        >
          <div
            className={`flex items-center justify-between text-xs font-bold uppercase ${
              summary.loginGagal > 0 ? "text-rose-800" : "text-slate-600"
            }`}
          >
            <span>Peringatan Keamanan</span>
            <ShieldAlert
              className={`h-4 w-4 ${
                summary.loginGagal > 0 ? "text-rose-600" : "text-slate-400"
              }`}
            />
          </div>
          <div
            className={`mt-2 text-2xl font-extrabold ${
              summary.loginGagal > 0 ? "text-rose-950" : "text-slate-900"
            }`}
          >
            {summary.loginGagal} Kejadian
          </div>
          <div
            className={`mt-1 text-xs font-medium ${
              summary.loginGagal > 0 ? "text-rose-800" : "text-slate-500"
            }`}
          >
            Login gagal / akses tanpa izin
          </div>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          {feedback}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-900">
          {error}
        </div>
      )}

      {/* Filter Bar */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {ROLE_FILTERS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  roleFilter === r
                    ? "bg-slate-900 text-white"
                    : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => clearOldLogs(30)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus &gt;30 Hari
            </button>
            <button
              type="button"
              onClick={clearAllLogs}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800 hover:bg-rose-100"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Bersihkan Semua
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari aktivitas, username, IP..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <select
            value={modulFilter}
            onChange={(e) => setModulFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
          >
            <option value="Semua">Semua Modul</option>
            {modulOptions.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <select
            value={aksiFilter}
            onChange={(e) => setAksiFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium"
          >
            <option value="Semua">Semua Aksi</option>
            {aksiOptions.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Memuat riwayat log aktivitas...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Belum ada log aktivitas yang cocok dengan filter saat ini.
          </div>
        ) : (
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Waktu (WIB)</th>
                <th className="px-4 py-3">Pengurus / Peran</th>
                <th className="px-4 py-3">Aksi</th>
                <th className="px-4 py-3">Modul</th>
                <th className="px-4 py-3">Keterangan Aktivitas</th>
                <th className="px-4 py-3">IP / Perangkat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-700">
                    {formatWaktuIndo(l.waktu)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${roleBadgeClass(l.role)}`}
                    >
                      {l.role}
                    </span>
                    <div className="mt-0.5 text-xs text-slate-500">{l.username}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-extrabold ${aksiBadgeClass(l.aksi)}`}
                    >
                      {l.aksi}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs font-bold text-slate-700">
                    {l.modul}
                  </td>
                  <td className="px-4 py-3 text-slate-800">{l.deskripsi}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    <div className="font-mono">{l.ip_address || "-"}</div>
                    <div title={l.user_agent}>{ringkasPerangkat(l.user_agent)}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Users,
  Home,
  ArrowLeftRight,
  BarChart3,
  Plus,
  Download,
  Trash2,
  Edit3,
  MessageCircle,
  Search,
} from "lucide-react";
import type { KartuKeluarga, MutasiWarga, Warga } from "@/lib/db";
import {
  buildWhatsAppUrl,
  escapeCsvCell,
  formatTanggalIndo,
  getTodayISO,
  hitungUsia,
  isLansia,
  KATEGORI_RENTAN_OPTIONS,
} from "@/lib/utils";
import { usePengurusRole } from "@/components/PengurusRoleContext";
import RoleNoticeBanner from "@/components/RoleNoticeBanner";
import { PERMISSIONS } from "@/lib/permissions";

type KKWithCount = KartuKeluarga & { jumlah_anggota?: number };

export default function WargaPage() {
  const role = usePengurusRole();
  const canEdit = PERMISSIONS.wargaEdit(role);
  const canDelete = PERMISSIONS.wargaDelete(role);
  const [tab, setTab] = useState<"warga" | "kk" | "mutasi" | "rekap">("warga");
  const [wargaList, setWargaList] = useState<Warga[]>([]);
  const [kkList, setKkList] = useState<KKWithCount[]>([]);
  const [mutasiList, setMutasiList] = useState<MutasiWarga[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"semua" | "lansia" | "rentan" | "kontrak">("semua");
  const [search, setSearch] = useState("");
  const [feedback, setFeedback] = useState("");

  // Form Modal Warga
  const [showWargaForm, setShowWargaForm] = useState(false);
  const [editingWargaId, setEditingWargaId] = useState<number | null>(null);
  const [wForm, setWForm] = useState({
    kk_id: "",
    nik: "",
    nama: "",
    jenis_kelamin: "L",
    tempat_lahir: "",
    tanggal_lahir: "",
    agama: "Islam",
    pekerjaan: "",
    status_kawin: "Kawin",
    hubungan_keluarga: "Kepala Keluarga",
    no_wa: "",
    status_warga: "Aktif",
    kategori_rentan: "",
    kontak_keluarga_darurat: "",
  });

  // Form KK
  const [showKkForm, setShowKkForm] = useState(false);
  const [editingKkId, setEditingKkId] = useState<number | null>(null);
  const [kkForm, setKkForm] = useState({
    no_kk: "",
    kepala_keluarga: "",
    alamat: "",
    no_rumah: "",
    status_hunian: "Tetap",
    catatan: "",
  });

  // Form Mutasi
  const [showMutasiForm, setShowMutasiForm] = useState(false);
  const [mForm, setMForm] = useState({
    warga_id: "",
    nama_warga: "",
    nik: "",
    jenis_mutasi: "Masuk",
    tanggal_mutasi: getTodayISO(),
    keterangan: "",
  });

  async function loadAll() {
    setLoading(true);
    try {
      const [rw, rk, rm] = await Promise.all([
        fetch("/api/warga"),
        fetch("/api/kk"),
        fetch("/api/mutasi"),
      ]);
      const [jw, jk, jm] = await Promise.all([rw.json(), rk.json(), rm.json()]);
      setWargaList(jw.data || []);
      setKkList(jk.data || []);
      setMutasiList(jm.data || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function flash(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(""), 3500);
  }

  const filteredWarga = useMemo(() => {
    return wargaList.filter((w) => {
      if (filter === "lansia" && !isLansia(w.tanggal_lahir)) return false;
      if (
        filter === "rentan" &&
        !["Lansia Tinggal Sendiri", "Lansia Butuh Pendampingan", "Disabilitas"].includes(
          w.kategori_rentan
        )
      ) {
        return false;
      }
      if (filter === "kontrak" && !["Kontrak", "Kos"].includes(w.status_hunian || "")) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          w.nama.toLowerCase().includes(q) ||
          w.nik.includes(q) ||
          (w.alamat || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [wargaList, filter, search]);

  const rekap = useMemo(() => {
    const aktif = wargaList.filter((w) => w.status_warga === "Aktif");
    const l = aktif.filter((w) => w.jenis_kelamin === "L").length;
    const p = aktif.filter((w) => w.jenis_kelamin === "P").length;
    const balita = aktif.filter((w) => hitungUsia(w.tanggal_lahir) < 5).length;
    const anak = aktif.filter((w) => {
      const u = hitungUsia(w.tanggal_lahir);
      return u >= 5 && u < 18;
    }).length;
    const dewasa = aktif.filter((w) => {
      const u = hitungUsia(w.tanggal_lahir);
      return u >= 18 && u < 60;
    }).length;
    const lansia = aktif.filter((w) => hitungUsia(w.tanggal_lahir) >= 60).length;
    const rentan = aktif.filter((w) =>
      ["Lansia Tinggal Sendiri", "Lansia Butuh Pendampingan", "Disabilitas"].includes(
        w.kategori_rentan
      )
    ).length;
    const kkTetap = kkList.filter((k) => k.status_hunian === "Tetap").length;
    const kkKontrak = kkList.filter((k) => k.status_hunian !== "Tetap").length;
    return { total: aktif.length, l, p, balita, anak, dewasa, lansia, rentan, kkTetap, kkKontrak };
  }, [wargaList, kkList]);

  async function submitWarga(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/warga", {
      method: editingWargaId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingWargaId ? { ...wForm, id: editingWargaId } : wForm),
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Gagal menyimpan data warga.");
      return;
    }
    setShowWargaForm(false);
    setEditingWargaId(null);
    flash(editingWargaId ? "Data warga berhasil diperbarui." : "Warga baru berhasil ditambahkan.");
    await loadAll();
  }

  async function deleteWarga(id: number, nama: string) {
    if (!confirm(`Hapus data warga "${nama}"?`)) return;
    await fetch(`/api/warga?id=${id}`, { method: "DELETE" });
    flash("Data warga dihapus.");
    await loadAll();
  }

  async function submitKk(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/kk", {
      method: editingKkId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingKkId ? { ...kkForm, id: editingKkId } : kkForm),
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Gagal menyimpan KK.");
      return;
    }
    setShowKkForm(false);
    setEditingKkId(null);
    flash(editingKkId ? "Data KK diperbarui." : "Kartu Keluarga baru ditambahkan.");
    await loadAll();
  }

  async function submitMutasi(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/mutasi", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mForm),
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Gagal mencatat mutasi.");
      return;
    }
    setShowMutasiForm(false);
    setMForm({
      warga_id: "",
      nama_warga: "",
      nik: "",
      jenis_mutasi: "Masuk",
      tanggal_mutasi: getTodayISO(),
      keterangan: "",
    });
    flash("Mutasi warga berhasil dicatat.");
    await loadAll();
  }

  function exportCsv() {
    const header = [
      "NIK",
      "No KK",
      "Nama",
      "JK",
      "Tanggal Lahir",
      "Usia",
      "Alamat",
      "Status Hunian",
      "Status Warga",
      "Kategori Rentan",
      "No WA",
      "Kontak Keluarga Darurat",
    ];
    const rows = wargaList.map((w) => [
      w.nik,
      w.no_kk || "",
      w.nama,
      w.jenis_kelamin,
      w.tanggal_lahir,
      hitungUsia(w.tanggal_lahir),
      w.alamat || "",
      w.status_hunian || "",
      w.status_warga,
      w.kategori_rentan,
      w.no_wa,
      w.kontak_keluarga_darurat,
    ]);
    const csv = [header, ...rows].map((r) => r.map(escapeCsvCell).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `data-warga-rt-${getTodayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Data Warga, KK &amp; Mutasi
          </h1>
          <p className="text-sm text-slate-600">
            Buku Induk Penduduk RT lengkap dengan penanda lansia &amp; kontak darurat keluarga.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-50"
        >
          <Download className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          {feedback}
        </div>
      )}

      {role === "Bendahara" && (
        <RoleNoticeBanner
          variant="readonly"
          title="Mode Pantau (Lihat Saja) — Akun Bendahara RT"
          description="Anda dapat melihat data warga, daftar KK, kontak WhatsApp, dan export CSV untuk keperluan pencocokan iuran. Penambahan dan perubahan data kependudukan dikelola oleh Sekretaris & Ketua RT."
        />
      )}
      {role === "Ketua" && (
        <RoleNoticeBanner
          variant="backup"
          title="Mode Backup Sekretaris — Akun Ketua RT"
          description="Anda dapat menambah dan memperbarui data warga, KK, serta mutasi apabila Sekretaris sedang berhalangan. Penghapusan permanen data hanya dapat dilakukan oleh Sekretaris RT."
        />
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: "warga" as const, label: `Daftar Warga (${wargaList.length})`, icon: Users },
          { id: "kk" as const, label: `Kartu Keluarga (${kkList.length})`, icon: Home },
          { id: "mutasi" as const, label: `Buku Mutasi (${mutasiList.length})`, icon: ArrowLeftRight },
          { id: "rekap" as const, label: "Rekap Laporan RW", icon: BarChart3 },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${
                tab === t.id
                  ? "bg-emerald-700 text-white shadow"
                  : "bg-white text-slate-700 hover:bg-slate-200"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500">
          Memuat data warga...
        </div>
      ) : tab === "warga" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { id: "semua" as const, label: "Semua" },
                { id: "lansia" as const, label: "Lansia (≥60 thn)" },
                { id: "rentan" as const, label: "Perlu Perhatian" },
                { id: "kontrak" as const, label: "Kontrak / Kos" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    filter === f.id
                      ? "bg-slate-900 text-white"
                      : "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama / NIK / alamat"
                  className="rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-emerald-600 focus:outline-none"
                />
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingWargaId(null);
                    setWForm({
                      kk_id: kkList[0]?.id ? String(kkList[0].id) : "",
                      nik: "",
                      nama: "",
                      jenis_kelamin: "L",
                      tempat_lahir: "",
                      tanggal_lahir: "",
                      agama: "Islam",
                      pekerjaan: "",
                      status_kawin: "Kawin",
                      hubungan_keluarga: "Kepala Keluarga",
                      no_wa: "",
                      status_warga: "Aktif",
                      kategori_rentan: "",
                      kontak_keluarga_darurat: "",
                    });
                    setShowWargaForm(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
                >
                  <Plus className="h-4 w-4" />
                  Tambah Warga
                </button>
              )}
            </div>
          </div>

          {showWargaForm && (
            <form
              onSubmit={submitWarga}
              className="rounded-2xl border-2 border-emerald-300 bg-emerald-50/40 p-5 space-y-4"
            >
              <h3 className="text-base font-extrabold text-slate-900">
                {editingWargaId ? "Edit Data Warga" : "Tambah Warga Baru"}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  required
                  placeholder="NIK (16 digit)"
                  value={wForm.nik}
                  onChange={(e) => setWForm({ ...wForm, nik: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Nama Lengkap"
                  value={wForm.nama}
                  onChange={(e) => setWForm({ ...wForm, nama: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <select
                  value={wForm.kk_id}
                  onChange={(e) => setWForm({ ...wForm, kk_id: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">— Pilih Kartu Keluarga —</option>
                  {kkList.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.kepala_keluarga} ({k.alamat})
                    </option>
                  ))}
                </select>
                <select
                  value={wForm.jenis_kelamin}
                  onChange={(e) => setWForm({ ...wForm, jenis_kelamin: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="L">Laki-laki</option>
                  <option value="P">Perempuan</option>
                </select>
                <input
                  placeholder="Tempat Lahir"
                  value={wForm.tempat_lahir}
                  onChange={(e) => setWForm({ ...wForm, tempat_lahir: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  value={wForm.tanggal_lahir}
                  onChange={(e) => setWForm({ ...wForm, tanggal_lahir: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  placeholder="Pekerjaan"
                  value={wForm.pekerjaan}
                  onChange={(e) => setWForm({ ...wForm, pekerjaan: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  placeholder="No. HP / WhatsApp"
                  value={wForm.no_wa}
                  onChange={(e) => setWForm({ ...wForm, no_wa: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <select
                  value={wForm.kategori_rentan}
                  onChange={(e) => setWForm({ ...wForm, kategori_rentan: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {KATEGORI_RENTAN_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt || "Tidak ada penanda khusus"}
                    </option>
                  ))}
                </select>
                <input
                  placeholder="Kontak Keluarga Darurat (mis. Rina Anak - 0812...)"
                  value={wForm.kontak_keluarga_darurat}
                  onChange={(e) =>
                    setWForm({ ...wForm, kontak_keluarga_darurat: e.target.value })
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-2"
                />
                <select
                  value={wForm.status_warga}
                  onChange={(e) => setWForm({ ...wForm, status_warga: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Pindah">Pindah</option>
                  <option value="Meninggal">Meninggal</option>
                </select>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-800"
                >
                  Simpan Warga
                </button>
                <button
                  type="button"
                  onClick={() => setShowWargaForm(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700"
                >
                  Batal
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Nama &amp; NIK</th>
                  <th className="px-4 py-3">Usia / JK</th>
                  <th className="px-4 py-3">Alamat &amp; Hunian</th>
                  <th className="px-4 py-3">Penanda Lansia / Darurat</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredWarga.map((w) => {
                  const usia = hitungUsia(w.tanggal_lahir);
                  return (
                    <tr key={w.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{w.nama}</div>
                        <div className="text-xs text-slate-500">NIK: {w.nik}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">
                          {usia > 0 ? `${usia} thn` : "-"} • {w.jenis_kelamin}
                        </div>
                        {usia >= 60 && (
                          <span className="inline-block rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800">
                            LANSIA
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div>{w.alamat || "-"}</div>
                        <div className="text-xs text-slate-500">
                          {w.status_hunian || "Tetap"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {w.kategori_rentan && (
                          <span className="inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                            {w.kategori_rentan}
                          </span>
                        )}
                        {w.kontak_keluarga_darurat && (
                          <div className="mt-0.5 text-xs text-slate-600">
                            Darurat: {w.kontak_keluarga_darurat}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            w.status_warga === "Aktif"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {w.status_warga}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          {(w.no_wa || w.kontak_keluarga_darurat) && (
                            <a
                              href={buildWhatsAppUrl(
                                w.no_wa || w.kontak_keluarga_darurat,
                                `Assalamualaikum Bapak/Ibu ${w.nama}, kami dari Pengurus RT.`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg bg-green-600 p-1.5 text-white hover:bg-green-700"
                              title="WA Warga"
                            >
                              <MessageCircle className="h-4 w-4" />
                            </a>
                          )}
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingWargaId(w.id);
                                setWForm({
                                  kk_id: w.kk_id ? String(w.kk_id) : "",
                                  nik: w.nik,
                                  nama: w.nama,
                                  jenis_kelamin: w.jenis_kelamin,
                                  tempat_lahir: w.tempat_lahir,
                                  tanggal_lahir: w.tanggal_lahir,
                                  agama: w.agama,
                                  pekerjaan: w.pekerjaan,
                                  status_kawin: w.status_kawin,
                                  hubungan_keluarga: w.hubungan_keluarga,
                                  no_wa: w.no_wa,
                                  status_warga: w.status_warga,
                                  kategori_rentan: w.kategori_rentan,
                                  kontak_keluarga_darurat: w.kontak_keluarga_darurat,
                                });
                                setShowWargaForm(true);
                              }}
                              className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
                              title="Edit"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => deleteWarga(w.id, w.nama)}
                              className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100"
                              title="Hapus"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : tab === "kk" ? (
        <div className="space-y-4">
          {canEdit && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setEditingKkId(null);
                  setKkForm({
                    no_kk: "",
                    kepala_keluarga: "",
                    alamat: "",
                    no_rumah: "",
                    status_hunian: "Tetap",
                    catatan: "",
                  });
                  setShowKkForm(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
              >
                <Plus className="h-4 w-4" />
                Tambah Kartu Keluarga
              </button>
            </div>
          )}

          {showKkForm && (
            <form
              onSubmit={submitKk}
              className="rounded-2xl border-2 border-emerald-300 bg-emerald-50/40 p-5 space-y-3"
            >
              <h3 className="font-extrabold text-slate-900">
                {editingKkId ? "Edit Kartu Keluarga" : "Tambah Kartu Keluarga"}
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  required
                  placeholder="No. KK (16 digit)"
                  value={kkForm.no_kk}
                  onChange={(e) => setKkForm({ ...kkForm, no_kk: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Nama Kepala Keluarga"
                  value={kkForm.kepala_keluarga}
                  onChange={(e) =>
                    setKkForm({ ...kkForm, kepala_keluarga: e.target.value })
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <select
                  value={kkForm.status_hunian}
                  onChange={(e) =>
                    setKkForm({ ...kkForm, status_hunian: e.target.value })
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Tetap">Warga Tetap</option>
                  <option value="Kontrak">Kontrak / Sewa</option>
                  <option value="Kos">Kos</option>
                </select>
                <input
                  required
                  placeholder="Alamat (mis. Jl. Melati No. 05)"
                  value={kkForm.alamat}
                  onChange={(e) => setKkForm({ ...kkForm, alamat: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-2"
                />
                <input
                  placeholder="Catatan khusus (opsional)"
                  value={kkForm.catatan}
                  onChange={(e) => setKkForm({ ...kkForm, catatan: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-bold text-white"
                >
                  Simpan KK
                </button>
                <button
                  type="button"
                  onClick={() => setShowKkForm(false)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700"
                >
                  Batal
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {kkList.map((k) => (
              <div
                key={k.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                      {k.status_hunian}
                    </span>
                    <h3 className="mt-1.5 text-base font-extrabold text-slate-900">
                      {k.kepala_keluarga}
                    </h3>
                    <div className="text-xs text-slate-500">No. KK: {k.no_kk}</div>
                    <div className="mt-1 text-sm text-slate-700">{k.alamat}</div>
                    {k.catatan && (
                      <div className="mt-1 text-xs italic text-slate-500">
                        {k.catatan}
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-extrabold text-emerald-800">
                      {k.jumlah_anggota ?? 0} Jiwa
                    </div>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingKkId(k.id);
                          setKkForm({
                            no_kk: k.no_kk,
                            kepala_keluarga: k.kepala_keluarga,
                            alamat: k.alamat,
                            no_rumah: k.no_rumah,
                            status_hunian: k.status_hunian,
                            catatan: k.catatan,
                          });
                          setShowKkForm(true);
                        }}
                        className="mt-2 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : tab === "mutasi" ? (
        <div className="space-y-4">
          {canEdit && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowMutasiForm(!showMutasiForm)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-800"
              >
                <Plus className="h-4 w-4" />
                Catat Mutasi Baru
              </button>
            </div>
          )}

          {showMutasiForm && (
            <form
              onSubmit={submitMutasi}
              className="rounded-2xl border-2 border-emerald-300 bg-emerald-50/40 p-5 space-y-3"
            >
              <h3 className="font-extrabold text-slate-900">Catat Mutasi Warga</h3>
              <p className="text-xs text-slate-600">
                Jika memilih warga yang sudah ada untuk mutasi Keluar/Meninggal, status warga otomatis diperbarui.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select
                  value={mForm.jenis_mutasi}
                  onChange={(e) => setMForm({ ...mForm, jenis_mutasi: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="Masuk">Pindah Masuk</option>
                  <option value="Keluar">Pindah Keluar</option>
                  <option value="Lahir">Kelahiran</option>
                  <option value="Meninggal">Kematian</option>
                </select>
                <input
                  type="date"
                  value={mForm.tanggal_mutasi}
                  onChange={(e) => setMForm({ ...mForm, tanggal_mutasi: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <select
                  value={mForm.warga_id}
                  onChange={(e) => {
                    const selected = wargaList.find(
                      (w) => String(w.id) === e.target.value
                    );
                    setMForm({
                      ...mForm,
                      warga_id: e.target.value,
                      nama_warga: selected ? selected.nama : mForm.nama_warga,
                      nik: selected ? selected.nik : mForm.nik,
                    });
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">— Pilih dari Data Warga (opsional) —</option>
                  {wargaList.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.nama} ({w.nik})
                    </option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Nama Warga"
                  value={mForm.nama_warga}
                  onChange={(e) => setMForm({ ...mForm, nama_warga: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  placeholder="NIK (opsional)"
                  value={mForm.nik}
                  onChange={(e) => setMForm({ ...mForm, nik: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <input
                  placeholder="Keterangan / Alasan"
                  value={mForm.keterangan}
                  onChange={(e) => setMForm({ ...mForm, keterangan: e.target.value })}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-bold text-white"
              >
                Simpan Mutasi
              </button>
            </form>
          )}

          <div className="space-y-3">
            {mutasiList.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                        m.jenis_mutasi === "Masuk" || m.jenis_mutasi === "Lahir"
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-slate-200 text-slate-900"
                      }`}
                    >
                      {m.jenis_mutasi}
                    </span>
                    <span className="ml-2 font-extrabold text-slate-900">
                      {m.nama_warga}
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-slate-600">
                    {formatTanggalIndo(m.tanggal_mutasi)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-700">{m.keterangan || "-"}</p>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-extrabold text-slate-900">
            Rekap Kependudukan untuk Laporan RW / Kelurahan
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Ringkasan otomatis dihitung dari warga berstatus <strong>Aktif</strong>.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Total Warga Aktif", val: `${rekap.total} jiwa` },
              { label: "Laki-laki", val: `${rekap.l} jiwa` },
              { label: "Perempuan", val: `${rekap.p} jiwa` },
              { label: "Lansia (≥60 thn)", val: `${rekap.lansia} jiwa` },
              { label: "KK Tetap", val: `${rekap.kkTetap} KK` },
              { label: "KK Kontrak/Kos", val: `${rekap.kkKontrak} KK` },
              { label: "Dewasa (18–59)", val: `${rekap.dewasa} jiwa` },
              { label: "Perlu Pendampingan", val: `${rekap.rentan} jiwa` },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="text-xs font-bold text-slate-500">{item.label}</div>
                <div className="mt-1 text-xl font-extrabold text-slate-900">
                  {item.val}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

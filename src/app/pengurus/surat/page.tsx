"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Plus,
  Archive,
  Printer,
  CheckCircle2,
  XCircle,
  MessageCircle,
  Trash2,
} from "lucide-react";
import type { ArsipSurat, ProfilRT, SuratPengantar, Warga } from "@/lib/db";
import {
  buildWhatsAppUrl,
  formatTanggalIndo,
  getTodayISO,
  KEPERLUAN_SURAT_OPTIONS,
} from "@/lib/utils";
import { usePengurusRole } from "@/components/PengurusRoleContext";
import RoleNoticeBanner from "@/components/RoleNoticeBanner";
import { PERMISSIONS } from "@/lib/permissions";

export default function SuratPage() {
  const role = usePengurusRole();
  const canManage = PERMISSIONS.suratManage(role);
  const canDelete = PERMISSIONS.suratDelete(role);
  const [tab, setTab] = useState<"daftar" | "buat" | "arsip">("daftar");
  const [suratList, setSuratList] = useState<SuratPengantar[]>([]);
  const [arsipList, setArsipList] = useState<ArsipSurat[]>([]);
  const [wargaList, setWargaList] = useState<Warga[]>([]);
  const [profil, setProfil] = useState<ProfilRT | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState("");

  // Create direct Surat Pengantar
  const [sForm, setSForm] = useState({
    warga_id: "",
    nik_pemohon: "",
    nama_pemohon: "",
    tempat_tgl_lahir: "",
    jenis_kelamin: "Laki-laki",
    agama: "Islam",
    pekerjaan: "",
    alamat: "",
    no_wa: "",
    jenis_keperluan: KEPERLUAN_SURAT_OPTIONS[0],
    keterangan_tambahan: "",
  });

  // Create Arsip
  const [aForm, setAForm] = useState({
    kategori: "Masuk",
    nomor_surat: "",
    tanggal_surat: getTodayISO(),
    pengirim_tujuan: "",
    perihal: "",
    ringkasan: "",
  });

  async function loadAll() {
    setLoading(true);
    try {
      const [rs, ra, rw, rp] = await Promise.all([
        fetch("/api/surat"),
        fetch("/api/arsip"),
        fetch("/api/warga"),
        fetch("/api/profil"),
      ]);
      const [js, ja, jw, jp] = await Promise.all([
        rs.json(),
        ra.json(),
        rw.json(),
        rp.json(),
      ]);
      setSuratList(js.data || []);
      setArsipList(ja.data || []);
      setWargaList(jw.data || []);
      setProfil(jp.data || null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function flash(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(""), 4000);
  }

  async function updateStatus(id: number, status: "Disetujui" | "Ditolak") {
    const res = await fetch("/api/surat", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Gagal memproses surat.");
      return;
    }
    flash(
      status === "Disetujui"
        ? `Surat disetujui! Nomor otomatis: ${json.nomor_surat} (tercatat di Buku Agenda).`
        : "Permohonan ditandai perlu konfirmasi."
    );
    await loadAll();
  }

  async function submitSuratBaru(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/surat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sForm),
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Gagal membuat surat.");
      return;
    }
    flash(`Surat Pengantar berhasil dibuat dengan nomor ${json.nomor_surat}.`);
    setSForm({
      warga_id: "",
      nik_pemohon: "",
      nama_pemohon: "",
      tempat_tgl_lahir: "",
      jenis_kelamin: "Laki-laki",
      agama: "Islam",
      pekerjaan: "",
      alamat: "",
      no_wa: "",
      jenis_keperluan: KEPERLUAN_SURAT_OPTIONS[0],
      keterangan_tambahan: "",
    });
    setTab("daftar");
    await loadAll();
  }

  async function submitArsip(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/arsip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(aForm),
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Gagal menyimpan arsip.");
      return;
    }
    flash("Arsip surat berhasil dicatat di Buku Agenda.");
    setAForm({
      kategori: "Masuk",
      nomor_surat: "",
      tanggal_surat: getTodayISO(),
      pengirim_tujuan: "",
      perihal: "",
      ringkasan: "",
    });
    await loadAll();
  }

  async function deleteArsip(id: number) {
    if (!confirm("Hapus arsip surat ini?")) return;
    await fetch(`/api/arsip?id=${id}`, { method: "DELETE" });
    await loadAll();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Layanan Surat Pengantar &amp; Buku Agenda
        </h1>
        <p className="text-sm text-slate-600">
          Penomoran surat otomatis berformat resmi RT/RW, siap cetak PDF A4 dan arsip surat masuk/keluar.
        </p>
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
          description="Pembuatan, persetujuan, dan pencetakan Surat Pengantar resmi hanya dikelola oleh Sekretaris RT dan Ketua RT (sebagai backup)."
        />
      )}
      {role === "Ketua" && (
        <RoleNoticeBanner
          variant="backup"
          title="Mode Backup Sekretaris — Akun Ketua RT"
          description="Anda dapat membuat, menyetujui, mencetak PDF Surat Pengantar, dan mencatat arsip apabila Sekretaris sedang berhalangan. Penghapusan arsip hanya oleh Sekretaris RT."
        />
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {[
          { id: "daftar" as const, label: `Permohonan & Surat (${suratList.length})`, icon: FileText, show: true },
          { id: "buat" as const, label: "Buat Surat Baru", icon: Plus, show: canManage },
          { id: "arsip" as const, label: `Buku Agenda (${arsipList.length})`, icon: Archive, show: true },
        ].filter((t) => t.show).map((t) => {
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
          Memuat data surat...
        </div>
      ) : tab === "daftar" ? (
        <div className="space-y-3">
          {suratList.map((s) => (
            <div
              key={s.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                        s.status === "Disetujui"
                          ? "bg-emerald-100 text-emerald-900"
                          : s.status === "Ditolak"
                          ? "bg-rose-100 text-rose-900"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {s.status}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      Sumber: {s.sumber} • {formatTanggalIndo(s.tanggal_pengajuan)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base font-extrabold text-slate-900">
                    {s.nama_pemohon}{" "}
                    {s.nomor_surat && (
                      <span className="text-xs font-bold text-emerald-800">
                        ({s.nomor_surat})
                      </span>
                    )}
                  </h3>
                  <div className="text-sm font-semibold text-slate-700">
                    {s.jenis_keperluan}
                  </div>
                  {s.keterangan_tambahan && (
                    <div className="mt-1 text-xs italic text-slate-600">
                      Catatan: {s.keterangan_tambahan}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {canManage && s.status === "Menunggu" && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateStatus(s.id, "Disetujui")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Setujui &amp; Buat Nomor
                      </button>
                      <button
                        type="button"
                        onClick={() => updateStatus(s.id, "Ditolak")}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100"
                      >
                        <XCircle className="h-4 w-4" />
                        Tunda
                      </button>
                    </>
                  )}
                  {canManage && s.status === "Disetujui" && (
                    <>
                      <Link
                        href={`/cetak/surat/${s.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                      >
                        <Printer className="h-4 w-4" />
                        Cetak / PDF A4
                      </Link>
                      {s.no_wa && (
                        <a
                          href={buildWhatsAppUrl(
                            s.no_wa,
                            `Assalamualaikum Bapak/Ibu ${s.nama_pemohon}. Surat Pengantar RT ${profil?.nomor_rt || ""}/${profil?.nomor_rw || ""} untuk keperluan *${s.jenis_keperluan}* (Nomor: ${s.nomor_surat}) sudah selesai dibuat. Silakan diambil atau beri tahu kami jika perlu diantar ke rumah. Terima kasih.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-green-700"
                        >
                          <MessageCircle className="h-4 w-4" />
                          Kabari WA
                        </a>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : tab === "buat" ? (
        <form
          onSubmit={submitSuratBaru}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        >
          <h3 className="text-lg font-extrabold text-slate-900">
            Buat Surat Pengantar Baru (Otomatis Terbit &amp; Bernomor)
          </h3>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Pilih dari Data Warga (Otomatis Mengisi Biodata)
            </label>
            <select
              value={sForm.warga_id}
              onChange={(e) => {
                const w = wargaList.find((x) => String(x.id) === e.target.value);
                if (!w) {
                  setSForm({ ...sForm, warga_id: "" });
                  return;
                }
                setSForm({
                  ...sForm,
                  warga_id: String(w.id),
                  nik_pemohon: w.nik,
                  nama_pemohon: w.nama,
                  tempat_tgl_lahir: `${w.tempat_lahir}, ${formatTanggalIndo(w.tanggal_lahir)}`,
                  jenis_kelamin: w.jenis_kelamin === "L" ? "Laki-laki" : "Perempuan",
                  agama: w.agama || "Islam",
                  pekerjaan: w.pekerjaan || "",
                  alamat: w.alamat
                    ? `${w.alamat}, RT ${profil?.nomor_rt || "004"} / RW ${profil?.nomor_rw || "002"}`
                    : "",
                  no_wa: w.no_wa || "",
                });
              }}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-medium"
            >
              <option value="">— Pilih warga terdaftar atau isi manual di bawah —</option>
              {wargaList
                .filter((w) => w.status_warga === "Aktif")
                .map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.nama} — {w.alamat || w.nik}
                  </option>
                ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Nama Lengkap Pemohon"
              value={sForm.nama_pemohon}
              onChange={(e) => setSForm({ ...sForm, nama_pemohon: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <input
              placeholder="NIK"
              value={sForm.nik_pemohon}
              onChange={(e) => setSForm({ ...sForm, nik_pemohon: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <input
              placeholder="Tempat, Tanggal Lahir"
              value={sForm.tempat_tgl_lahir}
              onChange={(e) =>
                setSForm({ ...sForm, tempat_tgl_lahir: e.target.value })
              }
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <select
              value={sForm.jenis_kelamin}
              onChange={(e) =>
                setSForm({ ...sForm, jenis_kelamin: e.target.value })
              }
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            >
              <option value="Laki-laki">Laki-laki</option>
              <option value="Perempuan">Perempuan</option>
            </select>
            <input
              placeholder="Agama"
              value={sForm.agama}
              onChange={(e) => setSForm({ ...sForm, agama: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <input
              placeholder="Pekerjaan"
              value={sForm.pekerjaan}
              onChange={(e) => setSForm({ ...sForm, pekerjaan: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <input
              placeholder="Alamat Lengkap"
              value={sForm.alamat}
              onChange={(e) => setSForm({ ...sForm, alamat: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
            <input
              placeholder="No. WhatsApp"
              value={sForm.no_wa}
              onChange={(e) => setSForm({ ...sForm, no_wa: e.target.value })}
              className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <select
            value={sForm.jenis_keperluan}
            onChange={(e) =>
              setSForm({ ...sForm, jenis_keperluan: e.target.value })
            }
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-semibold"
          >
            {KEPERLUAN_SURAT_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>

          <textarea
            rows={2}
            placeholder="Keterangan tambahan (misal: Untuk pengurusan berkas Taspen / BPJS)"
            value={sForm.keterangan_tambahan}
            onChange={(e) =>
              setSForm({ ...sForm, keterangan_tambahan: e.target.value })
            }
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
          >
            <FileText className="h-4 w-4" />
            Terbitkan Surat &amp; Catat ke Buku Agenda
          </button>
        </form>
      ) : (
        <div className="space-y-4">
          {canManage && (
            <form
              onSubmit={submitArsip}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
            >
              <h3 className="text-base font-extrabold text-slate-900">
                Catat Arsip Surat Masuk / Keluar
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select
                  value={aForm.kategori}
                  onChange={(e) => setAForm({ ...aForm, kategori: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="Masuk">Surat Masuk</option>
                  <option value="Keluar">Surat Keluar</option>
                </select>
                <input
                  required
                  placeholder="Nomor Surat"
                  value={aForm.nomor_surat}
                  onChange={(e) =>
                    setAForm({ ...aForm, nomor_surat: e.target.value })
                  }
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  value={aForm.tanggal_surat}
                  onChange={(e) =>
                    setAForm({ ...aForm, tanggal_surat: e.target.value })
                  }
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Pengirim / Tujuan"
                  value={aForm.pengirim_tujuan}
                  onChange={(e) =>
                    setAForm({ ...aForm, pengirim_tujuan: e.target.value })
                  }
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="Perihal"
                  value={aForm.perihal}
                  onChange={(e) => setAForm({ ...aForm, perihal: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Ringkasan isi surat"
                  value={aForm.ringkasan}
                  onChange={(e) =>
                    setAForm({ ...aForm, ringkasan: e.target.value })
                  }
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-bold text-white"
              >
                Simpan ke Buku Agenda
              </button>
            </form>
          )}

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-600">
                <tr>
                  <th className="px-4 py-3">Jenis</th>
                  <th className="px-4 py-3">Nomor &amp; Tanggal</th>
                  <th className="px-4 py-3">Pengirim / Tujuan</th>
                  <th className="px-4 py-3">Perihal</th>
                  <th className="px-4 py-3 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {arsipList.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          a.kategori === "Masuk"
                            ? "bg-sky-100 text-sky-900"
                            : "bg-emerald-100 text-emerald-900"
                        }`}
                      >
                        {a.kategori}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{a.nomor_surat}</div>
                      <div className="text-xs text-slate-500">
                        {formatTanggalIndo(a.tanggal_surat)}
                      </div>
                    </td>
                    <td className="px-4 py-3">{a.pengirim_tujuan}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold">{a.perihal}</div>
                      {a.ringkasan && (
                        <div className="text-xs text-slate-500">{a.ringkasan}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canDelete ? (
                        <button
                          type="button"
                          onClick={() => deleteArsip(a.id)}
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

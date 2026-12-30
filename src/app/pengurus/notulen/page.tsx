"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Megaphone,
  NotebookPen,
  Copy,
  Check,
  Printer,
  Trash2,
  Calendar,
  MapPin,
  ImagePlus,
  X,
  ExternalLink,
} from "lucide-react";
import type { NotulenRapat, PengumumanKegiatan, ProfilRT } from "@/lib/db";
import { formatTanggalIndo, getTodayISO } from "@/lib/utils";
import { usePengurusRole } from "@/components/PengurusRoleContext";
import RoleNoticeBanner from "@/components/RoleNoticeBanner";
import { PERMISSIONS } from "@/lib/permissions";

export default function NotulenKegiatanPage() {
  const role = usePengurusRole();
  const canManageNotulen = PERMISSIONS.notulenManage(role);
  const canDeleteNotulen = PERMISSIONS.notulenDelete(role);
  const [tab, setTab] = useState<"pengumuman" | "notulen">("pengumuman");
  const [pengumumanList, setPengumumanList] = useState<PengumumanKegiatan[]>([]);
  const [notulenList, setNotulenList] = useState<NotulenRapat[]>([]);
  const [profil, setProfil] = useState<ProfilRT | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");

  const [pForm, setPForm] = useState({
    judul: "",
    kategori: "Pengumuman",
    tanggal_kegiatan: getTodayISO(),
    waktu: "",
    lokasi: "",
    isi: "",
    penting: false,
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [nForm, setNForm] = useState({
    judul_rapat: "",
    tanggal: getTodayISO(),
    waktu: "19.30 - 21.00 WIB",
    lokasi: "",
    pimpinan_rapat: "",
    jumlah_hadir: 10,
    agenda: "",
    pembahasan: "",
    keputusan: "",
    tindak_lanjut: "",
  });

  async function loadAll() {
    const [rp, rn, rprof] = await Promise.all([
      fetch("/api/pengumuman"),
      fetch("/api/notulen"),
      fetch("/api/profil"),
    ]);
    const [jp, jn, jprof] = await Promise.all([rp.json(), rn.json(), rprof.json()]);
    setPengumumanList(jp.data || []);
    setNotulenList(jn.data || []);
    setProfil(jprof.data || null);
  }

  useEffect(() => {
    loadAll();
  }, []);

  function flash(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(""), 3500);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    if (!file) return;
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      alert("Format gambar harus JPG, PNG, WEBP, atau GIF.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("Ukuran gambar maksimal 5 MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function clearSelectedFile() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function compressImageIfNeeded(file: File): Promise<File> {
    if (file.type === "image/gif" || file.size <= 450 * 1024) {
      return file;
    }
    return new Promise<File>((resolve) => {
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(objUrl);
        const maxWidth = 1400;
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const nextName = file.name.replace(/\.[^.]+$/, "") + ".jpg";
            resolve(new File([blob], nextName, { type: "image/jpeg" }));
          },
          "image/jpeg",
          0.82
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      };
      img.src = objUrl;
    });
  }

  async function submitPengumuman(e: React.FormEvent) {
    e.preventDefault();
    setUploading(true);
    try {
      let gambarUrl = "";
      if (selectedFile) {
        const readyFile = await compressImageIfNeeded(selectedFile);
        const fd = new FormData();
        fd.append("file", readyFile);
        const upRes = await fetch("/api/uploads/pengumuman", {
          method: "POST",
          body: fd,
        });
        const upJson = await upRes.json();
        if (!upRes.ok) {
          alert(upJson.error || "Gagal mengunggah gambar.");
          return;
        }
        gambarUrl = upJson.url || "";
      }

      const res = await fetch("/api/pengumuman", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...pForm, gambar_url: gambarUrl }),
      });
      if (!res.ok) {
        alert("Gagal menyimpan pengumuman.");
        return;
      }
      setPForm({
        judul: "",
        kategori: "Pengumuman",
        tanggal_kegiatan: getTodayISO(),
        waktu: "",
        lokasi: "",
        isi: "",
        penting: false,
      });
      clearSelectedFile();
      flash("Pengumuman berhasil dipublikasikan ke Portal Warga.");
      await loadAll();
    } finally {
      setUploading(false);
    }
  }

  async function deletePengumuman(id: number) {
    if (!confirm("Hapus pengumuman ini?")) return;
    await fetch(`/api/pengumuman?id=${id}`, { method: "DELETE" });
    await loadAll();
  }

  async function submitNotulen(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/notulen", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(nForm),
    });
    if (!res.ok) {
      alert("Gagal menyimpan notulen.");
      return;
    }
    setNForm({
      judul_rapat: "",
      tanggal: getTodayISO(),
      waktu: "19.30 - 21.00 WIB",
      lokasi: "",
      pimpinan_rapat: profil?.nama_ketua_rt || "",
      jumlah_hadir: 10,
      agenda: "",
      pembahasan: "",
      keputusan: "",
      tindak_lanjut: "",
    });
    flash("Notulen rapat berhasil disimpan.");
    await loadAll();
  }

  async function deleteNotulen(id: number) {
    if (!confirm("Hapus notulen rapat ini?")) return;
    await fetch(`/api/notulen?id=${id}`, { method: "DELETE" });
    await loadAll();
  }

  async function copyBroadcastWa(p: PengumumanKegiatan) {
    const text = `Assalamualaikum Warahmatullahi Wabarakatuh / Salam Sejahtera.

*${p.kategori.toUpperCase()} — RT ${profil?.nomor_rt || "004"} / RW ${profil?.nomor_rw || "002"}*
*${p.judul}*

📅 Tanggal : ${formatTanggalIndo(p.tanggal_kegiatan)}
⏰ Waktu   : ${p.waktu || "-"}
📍 Tempat  : ${p.lokasi || "-"}

${p.isi}

Terima kasih atas perhatian Bapak/Ibu warga sekalian.
_Pengurus RT ${profil?.nomor_rt || "004"} / RW ${profil?.nomor_rw || "002"}_`;
    await navigator.clipboard.writeText(text);
    setCopiedId(p.id);
    flash("Teks broadcast WhatsApp disalin! Tinggal paste ke grup warga.");
    setTimeout(() => setCopiedId(null), 2500);
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Notulen Rapat &amp; Pengumuman Kegiatan
        </h1>
        <p className="text-sm text-slate-600">
          Buat jadwal kegiatan warga (tampil di Portal Warga + siap broadcast ke Grup WA) dan arsipkan notulen rapat.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          {feedback}
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setTab("pengumuman")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
            tab === "pengumuman"
              ? "bg-emerald-700 text-white shadow"
              : "bg-white text-slate-700 hover:bg-slate-200"
          }`}
        >
          <Megaphone className="h-4 w-4" />
          Pengumuman &amp; Kegiatan ({pengumumanList.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("notulen")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
            tab === "notulen"
              ? "bg-emerald-700 text-white shadow"
              : "bg-white text-slate-700 hover:bg-slate-200"
          }`}
        >
          <NotebookPen className="h-4 w-4" />
          Buku Notulen Rapat ({notulenList.length})
        </button>
      </div>

      {tab === "pengumuman" ? (
        <div className="space-y-5">
          <RoleNoticeBanner
            variant="info"
            title="Akses Bersama — Ketua, Sekretaris & Bendahara"
            description="Ketiga pengurus memiliki akses penuh untuk mempublikasikan pengumuman kegiatan, flyer/infografis, atau berita duka (beserta foto) apabila Sekretaris sedang berhalangan."
          />
          <form
            onSubmit={submitPengumuman}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
          >
            <h3 className="text-base font-extrabold text-slate-900">
              Tambah Pengumuman / Jadwal Kegiatan
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                required
                placeholder="Judul Pengumuman / Kegiatan"
                value={pForm.judul}
                onChange={(e) => setPForm({ ...pForm, judul: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={pForm.kategori}
                onChange={(e) => setPForm({ ...pForm, kategori: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="Pengumuman">Pengumuman</option>
                <option value="Posyandu Lansia">Posyandu Lansia</option>
                <option value="Kerja Bakti">Kerja Bakti</option>
                <option value="Rapat Warga">Rapat Warga</option>
                <option value="Sosial/Duka">Sosial / Duka</option>
              </select>
              <input
                type="date"
                value={pForm.tanggal_kegiatan}
                onChange={(e) =>
                  setPForm({ ...pForm, tanggal_kegiatan: e.target.value })
                }
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Waktu (mis. 08.00 - 11.00 WIB)"
                value={pForm.waktu}
                onChange={(e) => setPForm({ ...pForm, waktu: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                placeholder="Lokasi (mis. Balai RW 002)"
                value={pForm.lokasi}
                onChange={(e) => setPForm({ ...pForm, lokasi: e.target.value })}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
              />
            </div>
            <textarea
              required
              rows={3}
              placeholder="Tulis isi pengumuman dengan bahasa sopan dan jelas untuk warga sepuh..."
              value={pForm.isi}
              onChange={(e) => setPForm({ ...pForm, isi: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4">
              <label className="block text-sm font-bold text-slate-800">
                Lampiran Gambar (Opsional)
              </label>
              <p className="mt-0.5 text-xs text-slate-600">
                Flyer kegiatan, infografis, atau foto mendiang untuk berita duka (JPG, PNG, WEBP, GIF — maks. 5 MB).
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-50">
                  <ImagePlus className="h-4 w-4" />
                  <span>{selectedFile ? "Ganti Gambar" : "Pilih Gambar"}</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
                {selectedFile && (
                  <button
                    type="button"
                    onClick={clearSelectedFile}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100"
                  >
                    <X className="h-3.5 w-3.5" />
                    Hapus Gambar
                  </button>
                )}
              </div>
              {selectedFile && previewUrl && (
                <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Pratinjau gambar pengumuman"
                    className="max-h-56 w-auto max-w-full rounded-xl border border-slate-200 bg-white object-contain"
                  />
                  <div className="text-xs text-slate-600">
                    <div className="font-bold text-slate-800">{selectedFile.name}</div>
                    <div>{(selectedFile.size / 1024).toFixed(0)} KB</div>
                  </div>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={pForm.penting}
                  onChange={(e) =>
                    setPForm({ ...pForm, penting: e.target.checked })
                  }
                  className="h-4 w-4 accent-emerald-700"
                />
                Tandai sebagai Pengumuman Penting
              </label>
              <button
                type="submit"
                disabled={uploading}
                className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {uploading ? "Mengunggah..." : "Publikasikan"}
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {pengumumanList.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                        {p.kategori}
                      </span>
                      {p.penting === 1 && (
                        <span className="rounded-full bg-rose-600 px-2 py-0.5 text-xs font-bold text-white">
                          PENTING
                        </span>
                      )}
                    </div>
                    <h4 className="mt-1.5 text-base font-extrabold text-slate-900">
                      {p.judul}
                    </h4>
                    <div className="mt-1 flex flex-wrap gap-3 text-xs font-semibold text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatTanggalIndo(p.tanggal_kegiatan)}{" "}
                        {p.waktu ? `• ${p.waktu}` : ""}
                      </span>
                      {p.lokasi && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {p.lokasi}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
                      {p.isi}
                    </p>
                    {p.gambar_url && (
                      <div className="mt-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.gambar_url}
                          alt={p.judul}
                          className="max-h-60 w-auto max-w-full rounded-xl border border-slate-200 bg-slate-50 object-contain"
                        />
                        <a
                          href={p.gambar_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Lihat ukuran penuh
                        </a>
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => copyBroadcastWa(p)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-3 py-2 text-xs font-bold text-white hover:bg-green-700"
                    >
                      {copiedId === p.id ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Disalin
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Salin WA Grup
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePengumuman(p.id)}
                      className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {role === "Bendahara" && (
            <RoleNoticeBanner
              variant="readonly"
              title="Mode Lihat & Cetak — Akun Bendahara RT"
              description="Anda dapat membaca dan mencetak PDF notulen rapat. Pencatatan notulen baru dikelola oleh Sekretaris RT dan Ketua RT (sebagai backup)."
            />
          )}
          {role === "Ketua" && (
            <RoleNoticeBanner
              variant="backup"
              title="Mode Backup Sekretaris — Akun Ketua RT"
              description="Anda dapat mencatat dan mencetak notulen rapat apabila Sekretaris sedang berhalangan. Penghapusan notulen hanya oleh Sekretaris RT."
            />
          )}
          {canManageNotulen && (
            <form
              onSubmit={submitNotulen}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3"
            >
              <h3 className="text-base font-extrabold text-slate-900">
                Catat Notulen Rapat Warga Baru
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  required
                  placeholder="Judul Rapat"
                  value={nForm.judul_rapat}
                  onChange={(e) =>
                    setNForm({ ...nForm, judul_rapat: e.target.value })
                  }
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-2"
                />
                <input
                  type="date"
                  value={nForm.tanggal}
                  onChange={(e) => setNForm({ ...nForm, tanggal: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Waktu (mis. 19.30 - 21.00 WIB)"
                  value={nForm.waktu}
                  onChange={(e) => setNForm({ ...nForm, waktu: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Lokasi Rapat"
                  value={nForm.lokasi}
                  onChange={(e) => setNForm({ ...nForm, lokasi: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Jumlah Hadir"
                  value={nForm.jumlah_hadir}
                  onChange={(e) =>
                    setNForm({ ...nForm, jumlah_hadir: Number(e.target.value) })
                  }
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Pimpinan Rapat (mis. Ketua RT)"
                  value={nForm.pimpinan_rapat}
                  onChange={(e) =>
                    setNForm({ ...nForm, pimpinan_rapat: e.target.value })
                  }
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm sm:col-span-3"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Agenda Rapat"
                value={nForm.agenda}
                onChange={(e) => setNForm({ ...nForm, agenda: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <textarea
                rows={3}
                placeholder="Ringkasan Pembahasan / Aspirasi Warga"
                value={nForm.pembahasan}
                onChange={(e) =>
                  setNForm({ ...nForm, pembahasan: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Keputusan Rapat"
                value={nForm.keputusan}
                onChange={(e) =>
                  setNForm({ ...nForm, keputusan: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <textarea
                rows={2}
                placeholder="Tindak Lanjut & Penanggung Jawab"
                value={nForm.tindak_lanjut}
                onChange={(e) =>
                  setNForm({ ...nForm, tindak_lanjut: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-bold text-white hover:bg-emerald-800"
              >
                Simpan Notulen Rapat
              </button>
            </form>
          )}

          <div className="space-y-3">
            {notulenList.map((n) => (
              <div
                key={n.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <h4 className="text-base font-extrabold text-slate-900">
                      {n.judul_rapat}
                    </h4>
                    <div className="mt-1 text-xs font-semibold text-slate-600">
                      {formatTanggalIndo(n.tanggal)} • {n.waktu} • {n.lokasi} •
                      Hadir: {n.jumlah_hadir} warga
                    </div>
                    <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
                      <strong>Keputusan:</strong> {n.keputusan || "-"}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Link
                      href={`/cetak/notulen/${n.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      <Printer className="h-4 w-4" />
                      Cetak PDF
                    </Link>
                    {canDeleteNotulen && (
                      <button
                        type="button"
                        onClick={() => deleteNotulen(n.id)}
                        className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

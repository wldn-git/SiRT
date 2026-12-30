"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Search,
  Megaphone,
  Wallet,
  MessageCircle,
  Phone,
  CheckCircle2,
  Clock,
  ShieldCheck,
  MapPin,
  Calendar,
  AlertCircle,
  XCircle,
  HeartHandshake,
  ZoomIn,
  X,
} from "lucide-react";
import type { PengumumanKegiatan, ProfilRT } from "@/lib/db";
import {
  buildWhatsAppUrl,
  formatRupiah,
  formatTanggalIndo,
  KEPERLUAN_SURAT_OPTIONS,
} from "@/lib/utils";

interface StatusResult {
  id: number;
  nomor_surat: string;
  nama_pemohon: string;
  jenis_keperluan: string;
  status: "Menunggu" | "Disetujui" | "Ditolak";
  tanggal_pengajuan: string;
  tanggal_terbit: string;
  keterangan_tambahan: string;
}

interface Props {
  profil: ProfilRT;
  pengumuman: PengumumanKegiatan[];
  kasSummary: { totalMasuk: number; totalKeluar: number; saldo: number };
}

type FontMode = "normal" | "large" | "xlarge";

export default function PortalWargaClient({
  profil,
  pengumuman,
  kasSummary,
}: Props) {
  const [fontMode, setFontMode] = useState<FontMode>("large");
  const [activeSection, setActiveSection] = useState<
    "surat" | "cek" | "pengumuman" | "kas"
  >("surat");

  // Form Pengajuan Surat Sederhana
  const [nama, setNama] = useState("");
  const [nik, setNik] = useState("");
  const [noWa, setNoWa] = useState("");
  const [alamat, setAlamat] = useState("");
  const [keperluan, setKeperluan] = useState(KEPERLUAN_SURAT_OPTIONS[0]);
  const [catatan, setCatatan] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  // Cek Status Surat
  const [queryStatus, setQueryStatus] = useState("");
  const [searching, setSearching] = useState(false);
  const [statusResults, setStatusResults] = useState<StatusResult[] | null>(
    null
  );
  const [searchError, setSearchError] = useState("");

  // Lightbox gambar pengumuman
  const [lightboxImg, setLightboxImg] = useState<{
    url: string;
    title: string;
  } | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("sirt_font_mode") as FontMode | null;
    const mode = saved && ["normal", "large", "xlarge"].includes(saved)
      ? saved
      : "large";
    setFontMode(mode);
    document.documentElement.setAttribute("data-font-scale", mode);
  }, []);

  function applyFontMode(mode: FontMode) {
    setFontMode(mode);
    document.documentElement.setAttribute("data-font-scale", mode);
    localStorage.setItem("sirt_font_mode", mode);
  }

  async function handleSubmitSurat(e: React.FormEvent) {
    e.preventDefault();
    setSubmitMsg(null);
    if (!nama.trim()) {
      setSubmitMsg({
        type: "err",
        text: "Mohon tulis Nama Lengkap Bapak/Ibu terlebih dahulu.",
      });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/publik/pengajuan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama_pemohon: nama.trim(),
          nik_pemohon: nik.trim(),
          no_wa: noWa.trim(),
          alamat: alamat.trim(),
          jenis_keperluan: keperluan,
          keterangan_tambahan: catatan.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitMsg({
          type: "err",
          text: json.error || "Gagal mengirim permohonan surat.",
        });
      } else {
        setSubmitMsg({
          type: "ok",
          text: `Terima kasih Bapak/Ibu ${nama.trim()}. Permohonan surat Anda sudah masuk ke Sekretaris RT dan akan segera diproses.`,
        });
        setNama("");
        setNik("");
        setNoWa("");
        setAlamat("");
        setCatatan("");
      }
    } catch {
      setSubmitMsg({
        type: "err",
        text: "Koneksi bermasalah. Bapak/Ibu bisa langsung menghubungi Sekretaris RT lewat tombol WhatsApp di bawah.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCekStatus(e: React.FormEvent) {
    e.preventDefault();
    setSearchError("");
    setStatusResults(null);
    if (queryStatus.trim().length < 2) {
      setSearchError("Ketik minimal 2 huruf nama atau nomor HP/NIK Anda.");
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(
        `/api/publik/pengajuan?q=${encodeURIComponent(queryStatus.trim())}`
      );
      const json = await res.json();
      if (!res.ok) {
        setSearchError(json.error || "Gagal memeriksa status.");
      } else {
        setStatusResults(json.data || []);
      }
    } catch {
      setSearchError("Terjadi gangguan koneksi. Coba sebentar lagi.");
    } finally {
      setSearching(false);
    }
  }

  const waBantuanSurat = buildWhatsAppUrl(
    profil.wa_sekretaris,
    `Assalamualaikum Sekretaris RT ${profil.nomor_rt}/${profil.nomor_rw}, saya ${
      nama || "(Nama Saya)"
    } mohon bantuan untuk pembuatan Surat Pengantar keperluan: ${keperluan}. Terima kasih.`
  );

  const kategoriColor: Record<string, string> = {
    "Posyandu Lansia": "bg-rose-100 text-rose-900 border-rose-300",
    "Kerja Bakti": "bg-amber-100 text-amber-900 border-amber-300",
    "Rapat Warga": "bg-sky-100 text-sky-900 border-sky-300",
    "Sosial/Duka": "bg-slate-200 text-slate-900 border-slate-400",
    Pengumuman: "bg-emerald-100 text-emerald-900 border-emerald-300",
  };

  return (
    <div className="min-h-screen bg-[#f4f7f5]">
      {/* Top Accessibility & Identity Bar */}
      <header className="sticky top-0 z-30 border-b-2 border-emerald-700 bg-emerald-800 text-white shadow-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-800 shadow">
              <HeartHandshake className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold leading-tight tracking-tight">
                RT {profil.nomor_rt} / RW {profil.nomor_rw}
              </h1>
              <p className="text-xs font-medium text-emerald-100">
                {profil.nama_lingkungan} • Kel. {profil.kelurahan}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Elderly-friendly Font Size Control */}
            <div
              className="flex items-center rounded-xl bg-emerald-900/80 p-1"
              role="group"
              aria-label="Pengaturan Ukuran Huruf"
            >
              <span className="hidden px-2 text-xs font-semibold text-emerald-200 sm:inline">
                Ukuran Huruf:
              </span>
              {(
                [
                  { id: "normal", label: "A" },
                  { id: "large", label: "A+" },
                  { id: "xlarge", label: "A++" },
                ] as { id: FontMode; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => applyFontMode(item.id)}
                  className={`min-h-[36px] min-w-[42px] rounded-lg px-2 text-sm font-bold transition ${
                    fontMode === item.id
                      ? "bg-amber-300 text-slate-950 shadow"
                      : "text-white hover:bg-emerald-700"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <Link
              href="/login"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-400/60 bg-emerald-700 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Pengurus</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        {/* Warm Welcome Banner */}
        <section className="mb-6 rounded-2xl border-2 border-emerald-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <p className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                Portal Layanan Warga — Tanpa Perlu Login
              </p>
              <h2 className="text-2xl font-extrabold text-slate-900">
                Selamat Datang, Bapak &amp; Ibu Warga RT {profil.nomor_rt}
              </h2>
              <p className="mt-1 text-base text-slate-700">
                Pilih tombol besar di bawah untuk mengurus surat pengantar,
                melihat pengumuman, atau menghubungi pengurus lewat WhatsApp.
              </p>
            </div>
            <a
              href={buildWhatsAppUrl(
                profil.wa_sekretaris,
                `Assalamualaikum Sekretaris RT ${profil.nomor_rt}/${profil.nomor_rw}, saya butuh bantuan informasi/administrasi RT.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[54px] shrink-0 items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-base font-bold text-white shadow-md transition hover:bg-green-700"
            >
              <MessageCircle className="h-5 w-5" />
              <span>Chat WA Sekretaris</span>
            </a>
          </div>
        </section>

        {/* 4 Giant Action Cards */}
        <section
          aria-label="Menu Utama Warga"
          className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {[
            {
              id: "surat" as const,
              title: "Ajukan Surat Pengantar",
              desc: "Isi singkat 1 menit",
              icon: FileText,
              activeCls: "border-emerald-700 bg-emerald-700 text-white shadow-lg",
              idleCls:
                "border-emerald-200 bg-white text-slate-900 hover:border-emerald-500",
            },
            {
              id: "cek" as const,
              title: "Cek Status Surat",
              desc: "Sudah selesai / belum",
              icon: Search,
              activeCls: "border-sky-700 bg-sky-700 text-white shadow-lg",
              idleCls: "border-sky-200 bg-white text-slate-900 hover:border-sky-500",
            },
            {
              id: "pengumuman" as const,
              title: "Jadwal & Pengumuman",
              desc: `${pengumuman.length} info aktif`,
              icon: Megaphone,
              activeCls: "border-amber-600 bg-amber-600 text-white shadow-lg",
              idleCls:
                "border-amber-200 bg-white text-slate-900 hover:border-amber-500",
            },
            {
              id: "kas" as const,
              title: "Kas RT & Kontak Penting",
              desc: formatRupiah(kasSummary.saldo),
              icon: Wallet,
              activeCls: "border-teal-700 bg-teal-700 text-white shadow-lg",
              idleCls:
                "border-teal-200 bg-white text-slate-900 hover:border-teal-500",
            },
          ].map((card) => {
            const Icon = card.icon;
            const isActive = activeSection === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setActiveSection(card.id)}
                className={`flex min-h-[96px] items-center gap-3.5 rounded-2xl border-2 p-4 text-left transition ${
                  isActive ? card.activeCls : card.idleCls
                }`}
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-800"
                  }`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div>
                  <div className="text-base font-extrabold leading-snug">
                    {card.title}
                  </div>
                  <div
                    className={`mt-0.5 text-sm font-medium ${
                      isActive ? "text-white/90" : "text-slate-600"
                    }`}
                  >
                    {card.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </section>

        {/* Active Section Panel */}
        <section className="rounded-2xl border-2 border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          {activeSection === "surat" && (
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">
                Formulir Permohonan Surat Pengantar
              </h3>
              <p className="mt-1 text-base text-slate-600">
                Tidak perlu password. Cukup isi nama dan keperluan, lalu tekan
                tombol hijau di bawah. Untuk warga sepuh yang kesulitan jalan,
                tulis di kolom catatan agar pengurus bantu mengantar ke rumah.
              </p>

              {submitMsg && (
                <div
                  className={`mt-4 flex items-start gap-3 rounded-xl border-2 p-4 text-base font-semibold ${
                    submitMsg.type === "ok"
                      ? "border-emerald-400 bg-emerald-50 text-emerald-950"
                      : "border-rose-400 bg-rose-50 text-rose-950"
                  }`}
                >
                  {submitMsg.type === "ok" ? (
                    <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-rose-700" />
                  )}
                  <div>
                    <p>{submitMsg.text}</p>
                    {submitMsg.type === "ok" && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <a
                          href={waBantuanSurat}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-sm font-bold text-white hover:bg-green-700"
                        >
                          <MessageCircle className="h-4 w-4" />
                          Kirim Kabar ke WA Sekretaris
                        </a>
                        <button
                          type="button"
                          onClick={() => setActiveSection("cek")}
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-emerald-700 bg-white px-4 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-50"
                        >
                          Cek Status Surat Saya
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmitSurat} className="mt-5 space-y-5">
                <div>
                  <label className="mb-1.5 block text-base font-bold text-slate-900">
                    1. Nama Lengkap Sesuai KTP{" "}
                    <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    placeholder="Contoh: Bpk. Sutrisno"
                    className="min-h-[54px] w-full rounded-xl border-2 border-slate-300 bg-slate-50 px-4 text-base font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-base font-bold text-slate-900">
                    2. Pilih Keperluan Surat{" "}
                    <span className="text-rose-600">*</span>
                  </label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {KEPERLUAN_SURAT_OPTIONS.slice(0, 6).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setKeperluan(opt)}
                        className={`min-h-[50px] rounded-xl border-2 px-4 py-2.5 text-left text-sm font-bold transition ${
                          keperluan === opt
                            ? "border-emerald-700 bg-emerald-100 text-emerald-950"
                            : "border-slate-200 bg-white text-slate-800 hover:border-emerald-400"
                        }`}
                      >
                        {keperluan === opt ? "✓ " : ""}
                        {opt}
                      </button>
                    ))}
                  </div>
                  <select
                    value={keperluan}
                    onChange={(e) => setKeperluan(e.target.value)}
                    className="mt-2 min-h-[52px] w-full rounded-xl border-2 border-slate-300 bg-slate-50 px-4 text-base font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  >
                    {KEPERLUAN_SURAT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-base font-bold text-slate-900">
                      3. Nomor HP / WhatsApp (atau milik anak)
                    </label>
                    <input
                      type="tel"
                      value={noWa}
                      onChange={(e) => setNoWa(e.target.value)}
                      placeholder="Contoh: 081234567890"
                      className="min-h-[54px] w-full rounded-xl border-2 border-slate-300 bg-slate-50 px-4 text-base font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-base font-bold text-slate-900">
                      4. NIK KTP (Boleh dikosongkan jika lupa)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={nik}
                      onChange={(e) => setNik(e.target.value)}
                      placeholder="16 digit NIK"
                      className="min-h-[54px] w-full rounded-xl border-2 border-slate-300 bg-slate-50 px-4 text-base font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-base font-bold text-slate-900">
                      Alamat / Nomor Rumah
                    </label>
                    <input
                      type="text"
                      value={alamat}
                      onChange={(e) => setAlamat(e.target.value)}
                      placeholder="Contoh: Jl. Melati No. 04"
                      className="min-h-[54px] w-full rounded-xl border-2 border-slate-300 bg-slate-50 px-4 text-base font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-base font-bold text-slate-900">
                      Catatan (opsional)
                    </label>
                    <input
                      type="text"
                      value={catatan}
                      onChange={(e) => setCatatan(e.target.value)}
                      placeholder="Misal: Mohon diantar ke rumah"
                      className="min-h-[54px] w-full rounded-xl border-2 border-slate-300 bg-slate-50 px-4 text-base font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-base font-extrabold text-white shadow-md transition hover:bg-emerald-800 disabled:opacity-60"
                  >
                    <FileText className="h-5 w-5" />
                    <span>
                      {submitting
                        ? "Sedang Mengirim..."
                        : "Kirim Permohonan Surat"}
                    </span>
                  </button>
                  <a
                    href={waBantuanSurat}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[56px] items-center justify-center gap-2 rounded-xl border-2 border-green-600 bg-green-50 px-5 py-3 text-base font-bold text-green-900 transition hover:bg-green-100"
                  >
                    <MessageCircle className="h-5 w-5" />
                    <span>Kesulitan Mengisi? Chat WA</span>
                  </a>
                </div>
              </form>
            </div>
          )}

          {activeSection === "cek" && (
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">
                Cek Status Surat Pengantar Anda
              </h3>
              <p className="mt-1 text-base text-slate-600">
                Ketik nama Bapak/Ibu, nomor HP, atau NIK untuk melihat apakah
                surat pengantar sudah selesai dibuat pengurus.
              </p>

              <form
                onSubmit={handleCekStatus}
                className="mt-4 flex flex-col gap-3 sm:flex-row"
              >
                <input
                  type="text"
                  value={queryStatus}
                  onChange={(e) => setQueryStatus(e.target.value)}
                  placeholder="Contoh: Sutrisno atau 0812..."
                  className="min-h-[54px] flex-1 rounded-xl border-2 border-slate-300 bg-slate-50 px-4 text-base font-medium focus:border-sky-600 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={searching}
                  className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-sky-700 px-6 text-base font-extrabold text-white shadow hover:bg-sky-800"
                >
                  <Search className="h-5 w-5" />
                  <span>{searching ? "Mencari..." : "Cari Status"}</span>
                </button>
              </form>

              {searchError && (
                <p className="mt-3 rounded-xl border-2 border-rose-300 bg-rose-50 p-3 text-base font-semibold text-rose-900">
                  {searchError}
                </p>
              )}

              {statusResults && (
                <div className="mt-5 space-y-3">
                  {statusResults.length === 0 ? (
                    <div className="rounded-xl border-2 border-slate-200 bg-slate-50 p-5 text-center text-base text-slate-700">
                      Belum ditemukan permohonan dengan kata kunci tersebut.
                      Silakan coba ketik nama lain atau hubungi Sekretaris RT.
                    </div>
                  ) : (
                    statusResults.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border-2 border-slate-200 bg-slate-50 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h4 className="text-lg font-extrabold text-slate-900">
                              {item.nama_pemohon}
                            </h4>
                            <p className="text-base font-medium text-slate-700">
                              {item.jenis_keperluan}
                            </p>
                          </div>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-extrabold ${
                              item.status === "Disetujui"
                                ? "bg-emerald-200 text-emerald-950"
                                : item.status === "Ditolak"
                                ? "bg-rose-200 text-rose-950"
                                : "bg-amber-200 text-amber-950"
                            }`}
                          >
                            {item.status === "Disetujui" ? (
                              <>
                                <CheckCircle2 className="h-4 w-4" />
                                Sudah Selesai
                              </>
                            ) : item.status === "Ditolak" ? (
                              <>
                                <XCircle className="h-4 w-4" />
                                Perlu Konfirmasi
                              </>
                            ) : (
                              <>
                                <Clock className="h-4 w-4" />
                                Sedang Diproses
                              </>
                            )}
                          </span>
                        </div>
                        <div className="mt-2 text-sm text-slate-600">
                          Tanggal Pengajuan:{" "}
                          <strong>{formatTanggalIndo(item.tanggal_pengajuan)}</strong>
                          {item.nomor_surat && (
                            <>
                              {" "}
                              • No. Surat: <strong>{item.nomor_surat}</strong>
                            </>
                          )}
                        </div>
                        {item.status === "Disetujui" && (
                          <div className="mt-3 rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm font-semibold text-emerald-950">
                            Surat Anda sudah jadi dan siap diambil / diantar.
                            Silakan hubungi Sekretaris RT via WhatsApp.
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {activeSection === "pengumuman" && (
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">
                Papan Pengumuman &amp; Jadwal Kegiatan RT
              </h3>
              <p className="mt-1 text-base text-slate-600">
                Informasi terbaru seputar Posyandu Lansia, kerja bakti, rapat
                warga, dan pengumuman penting lingkungan RT {profil.nomor_rt}.
              </p>

              <div className="mt-5 space-y-4">
                {pengumuman.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-5 text-base text-slate-600">
                    Belum ada pengumuman aktif saat ini.
                  </p>
                ) : (
                  pengumuman.map((p) => (
                    <article
                      key={p.id}
                      className={`rounded-2xl border-2 p-5 ${
                        p.penting
                          ? "border-amber-400 bg-amber-50/70"
                          : "border-slate-200 bg-slate-50"
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-3 py-1 text-xs font-extrabold ${
                            kategoriColor[p.kategori] || kategoriColor.Pengumuman
                          }`}
                        >
                          {p.kategori}
                        </span>
                        {p.penting === 1 && (
                          <span className="rounded-full bg-rose-600 px-2.5 py-1 text-xs font-extrabold text-white">
                            PENTING
                          </span>
                        )}
                      </div>
                      <h4 className="mt-2.5 text-lg font-extrabold text-slate-900">
                        {p.judul}
                      </h4>
                      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold text-slate-700">
                        {p.tanggal_kegiatan && (
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-4 w-4 text-emerald-700" />
                            {formatTanggalIndo(p.tanggal_kegiatan)}
                            {p.waktu ? ` • ${p.waktu}` : ""}
                          </span>
                        )}
                        {p.lokasi && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-4 w-4 text-emerald-700" />
                            {p.lokasi}
                          </span>
                        )}
                      </div>
                      <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-slate-800">
                        {p.isi}
                      </p>
                      {p.gambar_url && (
                        <div className="mt-4">
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxImg({ url: p.gambar_url!, title: p.judul })
                            }
                            className={`block w-full overflow-hidden rounded-xl border-2 p-2 transition hover:opacity-95 ${
                              p.kategori === "Sosial/Duka"
                                ? "border-slate-700 bg-slate-900"
                                : "border-slate-200 bg-white"
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={p.gambar_url}
                              alt={p.judul}
                              className="mx-auto max-h-[420px] w-full rounded-lg object-contain"
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setLightboxImg({ url: p.gambar_url!, title: p.judul })
                            }
                            className="mt-2.5 inline-flex min-h-[46px] items-center gap-2 rounded-xl border-2 border-slate-800 bg-slate-900 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-slate-800"
                          >
                            <ZoomIn className="h-4 w-4" />
                            <span>Perbesar Gambar</span>
                          </button>
                        </div>
                      )}
                    </article>
                  ))
                )}
              </div>
            </div>
          )}

          {activeSection === "kas" && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">
                  Transparansi Saldo Kas RT {profil.nomor_rt}
                </h3>
                <p className="mt-1 text-base text-slate-600">
                  Ringkasan keuangan lingkungan yang dicatat bersama oleh
                  Bendahara &amp; Sekretaris RT.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-4">
                    <div className="text-sm font-bold text-emerald-900">
                      Saldo Kas Saat Ini
                    </div>
                    <div className="mt-1 text-2xl font-extrabold text-emerald-950">
                      {formatRupiah(kasSummary.saldo)}
                    </div>
                  </div>
                  <div className="rounded-2xl border-2 border-sky-200 bg-sky-50 p-4">
                    <div className="text-sm font-bold text-sky-900">
                      Total Pemasukan
                    </div>
                    <div className="mt-1 text-xl font-extrabold text-sky-950">
                      {formatRupiah(kasSummary.totalMasuk)}
                    </div>
                  </div>
                  <div className="rounded-2xl border-2 border-rose-200 bg-rose-50 p-4">
                    <div className="text-sm font-bold text-rose-900">
                      Total Pengeluaran
                    </div>
                    <div className="mt-1 text-xl font-extrabold text-rose-950">
                      {formatRupiah(kasSummary.totalKeluar)}
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-sm font-medium text-slate-600">
                  Iuran bulanan standar:{" "}
                  <strong>{formatRupiah(profil.iuran_bulanan)} / KK</strong>.
                </p>
              </div>

              <div className="border-t-2 border-slate-200 pt-5">
                <h3 className="text-xl font-extrabold text-slate-900">
                  Nomor Penting Pengurus &amp; Darurat
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    {
                      label: "Sekretaris RT (Layanan Surat)",
                      nama: profil.nama_sekretaris,
                      phone: profil.wa_sekretaris,
                      cls: "border-emerald-300 bg-emerald-50",
                    },
                    {
                      label: "Ketua RT",
                      nama: profil.nama_ketua_rt,
                      phone: profil.wa_ketua,
                      cls: "border-sky-300 bg-sky-50",
                    },
                    {
                      label: "Bendahara RT",
                      nama: profil.nama_bendahara,
                      phone: profil.wa_sekretaris,
                      cls: "border-teal-300 bg-teal-50",
                    },
                    {
                      label: "Nomor Darurat / Kesehatan",
                      nama: "Bantuan Cepat Warga / Ambulans",
                      phone: profil.wa_darurat,
                      cls: "border-rose-300 bg-rose-50",
                    },
                  ].map((k) => (
                    <div
                      key={k.label}
                      className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-4 ${k.cls}`}
                    >
                      <div>
                        <div className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
                          {k.label}
                        </div>
                        <div className="text-base font-extrabold text-slate-900">
                          {k.nama}
                        </div>
                        <div className="text-sm font-semibold text-slate-700">
                          {k.phone}
                        </div>
                      </div>
                      <div className="flex flex-col gap-1.5 sm:flex-row">
                        <a
                          href={`tel:${k.phone}`}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                          title="Telepon"
                        >
                          <Phone className="h-5 w-5" />
                        </a>
                        <a
                          href={buildWhatsAppUrl(
                            k.phone,
                            `Assalamualaikum ${k.nama}, saya warga RT ${profil.nomor_rt}/${profil.nomor_rw} ingin menghubungi terkait...`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-green-600 text-white hover:bg-green-700"
                          title="Chat WhatsApp"
                        >
                          <MessageCircle className="h-5 w-5" />
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      <footer className="mt-8 border-t border-slate-200 bg-white py-6 text-center text-sm text-slate-600">
        <p className="font-semibold text-slate-800">
          SiRT — RT {profil.nomor_rt} / RW {profil.nomor_rw} {profil.nama_lingkungan}
        </p>
        <p className="mt-1">
          Kelurahan {profil.kelurahan}, Kecamatan {profil.kecamatan},{" "}
          {profil.kota}
        </p>
      </footer>

      {lightboxImg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImg.title}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxImg(null)}
        >
          <div
            className="flex w-full max-w-4xl flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="truncate text-base font-extrabold text-white">
                {lightboxImg.title}
              </div>
              <button
                type="button"
                onClick={() => setLightboxImg(null)}
                className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-xl bg-white px-5 py-2.5 text-base font-extrabold text-slate-950 shadow hover:bg-slate-200"
              >
                <X className="h-5 w-5" />
                <span>Tutup</span>
              </button>
            </div>
            <div className="overflow-auto rounded-2xl bg-slate-950 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightboxImg.url}
                alt={lightboxImg.title}
                className="mx-auto max-h-[80vh] w-auto max-w-full rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

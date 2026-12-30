"use client";

import React, { useEffect, useState } from "react";
import { Save, CheckCircle2, KeyRound, ShieldCheck, AlertCircle } from "lucide-react";
import { usePengurusRole } from "@/components/PengurusRoleContext";
import RoleNoticeBanner from "@/components/RoleNoticeBanner";
import { PERMISSIONS, type PengurusRole } from "@/lib/permissions";

export default function PengaturanPage() {
  const ctxRole = usePengurusRole();
  const [form, setForm] = useState({
    nomor_rt: "004",
    nomor_rw: "002",
    nama_lingkungan: "",
    kelurahan: "",
    kecamatan: "",
    kota: "",
    provinsi: "",
    kode_pos: "",
    nama_ketua_rt: "",
    nama_sekretaris: "",
    nama_bendahara: "",
    nama_ketua_rw: "",
    wa_sekretaris: "",
    wa_ketua: "",
    wa_darurat: "",
    iuran_bulanan: 35000,
  });
  const [currentRole, setCurrentRole] = useState<PengurusRole>(ctxRole);
  const canEditProfil = PERMISSIONS.profilEdit(currentRole);
  const canResetOther = PERMISSIONS.passwordResetOther(currentRole);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");

  // Ubah password akun sendiri
  const [oldPwd, setOldPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdFeedback, setPwdFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Khusus Sekretaris: reset password Ketua / Bendahara
  const [resetKetuaPwd, setResetKetuaPwd] = useState("");
  const [resetBendaharaPwd, setResetBendaharaPwd] = useState("");
  const [resetFeedback, setResetFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [resettingRole, setResettingRole] = useState<PengurusRole | null>(null);

  useEffect(() => {
    fetch("/api/profil")
      .then((r) => r.json())
      .then((j) => {
        if (j.data) {
          setForm(j.data);
        }
        if (j.currentRole) {
          setCurrentRole(j.currentRole);
        }
      });
  }, []);

  async function handleSubmitProfil(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      const res = await fetch("/api/profil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "Gagal menyimpan pengaturan.");
      } else {
        setSavedMsg(
          "Profil RT berhasil disimpan! Semua Kop Surat & Portal Warga otomatis diperbarui."
        );
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleChangeOwnPassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdFeedback(null);
    if (!currentRole) return;
    if (newPwd.trim().length < 5) {
      setPwdFeedback({ type: "err", text: "Kata sandi baru minimal 5 karakter." });
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdFeedback({ type: "err", text: "Konfirmasi kata sandi baru tidak sama." });
      return;
    }

    setPwdSaving(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_role: currentRole,
          password_lama: oldPwd,
          password_baru: newPwd.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPwdFeedback({ type: "err", text: json.error || "Gagal mengubah kata sandi." });
      } else {
        setPwdFeedback({
          type: "ok",
          text:
            json.message ||
            `Kata sandi akun ${currentRole} berhasil diperbarui tanpa mengubah akun lainnya.`,
        });
        setOldPwd("");
        setNewPwd("");
        setConfirmPwd("");
      }
    } catch {
      setPwdFeedback({ type: "err", text: "Koneksi bermasalah. Silakan coba lagi." });
    } finally {
      setPwdSaving(false);
    }
  }

  async function handleResetOtherPassword(targetRole: "Ketua" | "Bendahara") {
    setResetFeedback(null);
    const pwd = targetRole === "Ketua" ? resetKetuaPwd.trim() : resetBendaharaPwd.trim();
    if (pwd.length < 5) {
      setResetFeedback({
        type: "err",
        text: `Kata sandi baru untuk akun ${targetRole} minimal 5 karakter.`,
      });
      return;
    }

    setResettingRole(targetRole);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target_role: targetRole,
          password_baru: pwd,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setResetFeedback({ type: "err", text: json.error || "Gagal mengatur ulang kata sandi." });
      } else {
        setResetFeedback({
          type: "ok",
          text: json.message || `Kata sandi akun ${targetRole} berhasil diatur ulang.`,
        });
        if (targetRole === "Ketua") setResetKetuaPwd("");
        if (targetRole === "Bendahara") setResetBendaharaPwd("");
      }
    } catch {
      setResetFeedback({ type: "err", text: "Koneksi bermasalah. Silakan coba lagi." });
    } finally {
      setResettingRole(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Pengaturan Profil RT &amp; Keamanan
        </h1>
        <p className="text-sm text-slate-600">
          Data profil dipakai otomatis pada Portal Warga, Kop Surat Pengantar A4, Notulen Rapat, dan template WhatsApp.
          Kata sandi setiap jabatan kini terpisah satu sama lain.
        </p>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          {savedMsg}
        </div>
      )}

      {!canEditProfil && (
        <RoleNoticeBanner
          variant="readonly"
          title={`Profil RT Mode Lihat Saja — Akun ${currentRole}`}
          description="Perubahan identitas wilayah & susunan pengurus hanya dapat dilakukan oleh Sekretaris RT atau Ketua RT. Anda tetap dapat mengganti kata sandi akun Bendahara di bawah ini."
        />
      )}

      {/* Profil RT Form */}
      {canEditProfil ? (
      <form
        onSubmit={handleSubmitProfil}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <h2 className="mb-3 text-base font-extrabold text-slate-900">
            Identitas Wilayah RT / RW
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Nomor RT</label>
              <input
                value={form.nomor_rt}
                onChange={(e) => setForm({ ...form, nomor_rt: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Nomor RW</label>
              <input
                value={form.nomor_rw}
                onChange={(e) => setForm({ ...form, nomor_rw: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Kode Pos</label>
              <input
                value={form.kode_pos}
                onChange={(e) => setForm({ ...form, kode_pos: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Nama Lingkungan / Perumahan / Kampung
              </label>
              <input
                value={form.nama_lingkungan}
                onChange={(e) =>
                  setForm({ ...form, nama_lingkungan: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Kelurahan / Desa</label>
              <input
                value={form.kelurahan}
                onChange={(e) => setForm({ ...form, kelurahan: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Kecamatan</label>
              <input
                value={form.kecamatan}
                onChange={(e) => setForm({ ...form, kecamatan: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Kota / Kabupaten</label>
              <input
                value={form.kota}
                onChange={(e) => setForm({ ...form, kota: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-5">
          <h2 className="mb-3 text-base font-extrabold text-slate-900">
            Susunan Pengurus &amp; Nomor WhatsApp
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Nama Ketua RT</label>
              <input
                value={form.nama_ketua_rt}
                onChange={(e) =>
                  setForm({ ...form, nama_ketua_rt: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Nama Sekretaris RT</label>
              <input
                value={form.nama_sekretaris}
                onChange={(e) =>
                  setForm({ ...form, nama_sekretaris: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Nama Bendahara RT</label>
              <input
                value={form.nama_bendahara}
                onChange={(e) =>
                  setForm({ ...form, nama_bendahara: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Nama Ketua RW (Pengetahui Surat)</label>
              <input
                value={form.nama_ketua_rw}
                onChange={(e) =>
                  setForm({ ...form, nama_ketua_rw: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">No. WA Sekretaris</label>
              <input
                value={form.wa_sekretaris}
                onChange={(e) =>
                  setForm({ ...form, wa_sekretaris: e.target.value })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">No. WA Ketua RT</label>
              <input
                value={form.wa_ketua}
                onChange={(e) => setForm({ ...form, wa_ketua: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">No. Darurat / Kesehatan</label>
              <input
                value={form.wa_darurat}
                onChange={(e) => setForm({ ...form, wa_darurat: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Iuran Bulanan Standar (Rp / KK)</label>
              <input
                type="number"
                value={form.iuran_bulanan}
                onChange={(e) =>
                  setForm({ ...form, iuran_bulanan: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-bold text-white shadow hover:bg-emerald-800 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? "Menyimpan..." : "Simpan Profil RT"}
        </button>
      </form>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-extrabold text-slate-900">
            Ringkasan Profil RT {form.nomor_rt} / RW {form.nomor_rw}
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-slate-700 sm:grid-cols-2">
            <div><span className="text-slate-500">Lingkungan:</span> <strong>{form.nama_lingkungan}</strong></div>
            <div><span className="text-slate-500">Kelurahan / Kec.:</span> <strong>{form.kelurahan} / {form.kecamatan}</strong></div>
            <div><span className="text-slate-500">Ketua RT:</span> <strong>{form.nama_ketua_rt}</strong></div>
            <div><span className="text-slate-500">Sekretaris RT:</span> <strong>{form.nama_sekretaris}</strong></div>
            <div><span className="text-slate-500">Bendahara RT:</span> <strong>{form.nama_bendahara}</strong></div>
            <div><span className="text-slate-500">Iuran Standar:</span> <strong>Rp {Number(form.iuran_bulanan || 0).toLocaleString("id-ID")} / KK</strong></div>
          </div>
        </div>
      )}

      {/* Keamanan & Kata Sandi Masing-Masing Akun */}
      <div className="space-y-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-emerald-700" />
            <h2 className="text-base font-extrabold text-slate-900">
              Ubah Kata Sandi Akun {currentRole || "Saya"}
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Perubahan ini <strong>hanya mengubah kata sandi akun {currentRole || "Anda"}</strong> dan
            tidak memengaruhi kata sandi akun pengurus lainnya.
          </p>

          {pwdFeedback && (
            <div
              className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold ${
                pwdFeedback.type === "ok"
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : "border-rose-300 bg-rose-50 text-rose-900"
              }`}
            >
              {pwdFeedback.type === "ok" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              {pwdFeedback.text}
            </div>
          )}

          <form onSubmit={handleChangeOwnPassword} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Kata Sandi Lama
              </label>
              <input
                type="password"
                required
                value={oldPwd}
                onChange={(e) => setOldPwd(e.target.value)}
                placeholder="Password saat ini"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Kata Sandi Baru (min. 5 karakter)
              </label>
              <input
                type="password"
                required
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                placeholder="Password baru"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Ulangi Kata Sandi Baru
              </label>
              <input
                type="password"
                required
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
                placeholder="Ketik ulang password baru"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={pwdSaving || !currentRole}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-slate-800 disabled:opacity-60"
              >
                <KeyRound className="h-4 w-4" />
                {pwdSaving ? "Menyimpan..." : `Simpan Kata Sandi ${currentRole || "Saya"}`}
              </button>
            </div>
          </form>
        </div>

        {/* Panel khusus Sekretaris untuk reset password Ketua / Bendahara */}
        {canResetOther && (
          <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-700" />
              <h2 className="text-base font-extrabold text-slate-900">
                Atur / Reset Kata Sandi Pengurus Lain (Khusus Sekretaris)
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Jika Ketua atau Bendahara lupa password, Anda bisa mengatur ulang kata sandi
              masing-masing akun di sini secara terpisah.
            </p>

            {resetFeedback && (
              <div
                className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold ${
                  resetFeedback.type === "ok"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                    : "border-rose-300 bg-rose-50 text-rose-900"
                }`}
              >
                {resetFeedback.type === "ok" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                {resetFeedback.text}
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-sm font-extrabold text-sky-900">
                  Akun Ketua RT (username: <code>ketua</code>)
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="password"
                    value={resetKetuaPwd}
                    onChange={(e) => setResetKetuaPwd(e.target.value)}
                    placeholder="Password baru Ketua (min. 5)"
                    className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={resettingRole === "Ketua"}
                    onClick={() => handleResetOtherPassword("Ketua")}
                    className="shrink-0 rounded-xl bg-sky-700 px-4 py-2 text-xs font-bold text-white hover:bg-sky-800 disabled:opacity-60"
                  >
                    {resettingRole === "Ketua" ? "Menyimpan..." : "Simpan"}
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-sm font-extrabold text-amber-900">
                  Akun Bendahara RT (username: <code>bendahara</code>)
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="password"
                    value={resetBendaharaPwd}
                    onChange={(e) => setResetBendaharaPwd(e.target.value)}
                    placeholder="Password baru Bendahara (min. 5)"
                    className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={resettingRole === "Bendahara"}
                    onClick={() => handleResetOtherPassword("Bendahara")}
                    className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-60"
                  >
                    {resettingRole === "Bendahara" ? "Menyimpan..." : "Simpan"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

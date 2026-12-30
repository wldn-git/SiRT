"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("sekretaris");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Login gagal.");
        return;
      }
      router.push("/pengurus");
      router.refresh();
    } catch {
      setError("Koneksi bermasalah. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f4f7f5] px-4 py-10">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-2 text-sm font-bold text-emerald-800 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Portal Warga
        </Link>

        <div className="rounded-2xl border-2 border-emerald-200 bg-white p-6 shadow-md sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-700 text-white shadow">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                Masuk Pengurus RT
              </h1>
              <p className="text-sm text-slate-600">
                Dashboard Sekretaris, Ketua &amp; Bendahara
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-900">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="jabatan-pengurus"
                className="mb-1.5 block text-sm font-bold text-slate-800"
              >
                Pilih Jabatan Pengurus
              </label>
              <select
                id="jabatan-pengurus"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-base font-semibold text-slate-900 focus:border-emerald-600 focus:outline-none"
              >
                <option value="sekretaris">Sekretaris RT</option>
                <option value="ketua">Ketua RT</option>
                <option value="bendahara">Bendahara RT</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-slate-800">
                Kata Sandi
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="min-h-[48px] w-full rounded-xl border-2 border-slate-300 px-3.5 text-base font-medium focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-base font-bold text-white shadow transition hover:bg-emerald-800 disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              <span>{loading ? "Memverifikasi..." : "Masuk Dashboard"}</span>
            </button>
          </form>

          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
            <p className="font-bold">Akun awal bawaan (kata sandi terpisah per jabatan):</p>
            <p className="mt-1">
              Username: <code className="rounded bg-white px-1.5 py-0.5 font-bold">sekretaris</code>,{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-bold">ketua</code>, atau{" "}
              <code className="rounded bg-white px-1.5 py-0.5 font-bold">bendahara</code>
            </p>
            <p className="mt-0.5">
              Kata sandi awal masing-masing: <code className="rounded bg-white px-1.5 py-0.5 font-bold">rt12345</code>{" "}
              (bisa diubah terpisah di Pengaturan RT)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import {
  CheckSquare,
  Square,
  FileSearch,
  BookOpen,
  HeartHandshake,
  MessageSquareText,
  Copy,
  Check,
} from "lucide-react";
import {
  BANK_TEMPLATE_WA,
  CHECKLIST_TUGAS_SEKRETARIS,
  KAMUS_SYARAT_SURAT,
  LIMA_BUKU_WAJIB_RT,
  TIPS_RAMAH_LANSIA,
} from "@/lib/buku-saku-data";
import type { ProfilRT } from "@/lib/db";
import { usePengurusRole } from "@/components/PengurusRoleContext";
import RoleNoticeBanner from "@/components/RoleNoticeBanner";
import { PERMISSIONS } from "@/lib/permissions";

export default function BukuSakuPage() {
  const role = usePengurusRole();
  const canEditChecklist = PERMISSIONS.sopChecklistEdit(role);
  const [tab, setTab] = useState<"tugas" | "syarat" | "tata" | "lansia" | "wa">("tugas");
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [searchSyarat, setSearchSyarat] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [profil, setProfil] = useState<ProfilRT | null>(null);

  useEffect(() => {
    Promise.all([fetch("/api/sop"), fetch("/api/profil")])
      .then(async ([rs, rp]) => {
        const js = await rs.json();
        const jp = await rp.json();
        setCheckedMap(js.data || {});
        setProfil(jp.data || null);
      })
      .catch(() => {});
  }, []);

  async function toggleCheck(id: string) {
    if (!canEditChecklist) return;
    const next = !checkedMap[id];
    setCheckedMap((prev) => ({ ...prev, [id]: next }));
    await fetch("/api/sop", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, selesai: next }),
    });
  }

  function fillTemplate(text: string) {
    return text
      .replaceAll("{RT}", `RT ${profil?.nomor_rt || "004"}`)
      .replaceAll("{RW}", `RW ${profil?.nomor_rw || "002"}`)
      .replaceAll("{LINGKUNGAN}", profil?.nama_lingkungan || "Perumahan Griya Asri")
      .replaceAll("{SEKRETARIS}", profil?.nama_sekretaris || "Sekretaris RT");
  }

  async function copyTemplate(id: string, isi: string) {
    await navigator.clipboard.writeText(fillTemplate(isi));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  const doneCount = CHECKLIST_TUGAS_SEKRETARIS.filter((i) => checkedMap[i.id]).length;
  const filteredSyarat = KAMUS_SYARAT_SURAT.filter(
    (s) =>
      s.nama.toLowerCase().includes(searchSyarat.toLowerCase()) ||
      s.perluCek.some((p) => p.toLowerCase().includes(searchSyarat.toLowerCase()))
  );

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-r from-emerald-800 to-teal-700 p-6 text-white shadow">
        <h1 className="text-2xl font-extrabold">
          Buku Saku &amp; SOP Belajar Sekretaris RT
        </h1>
        <p className="mt-1 text-sm text-emerald-100">
          Panduan praktis langkah demi langkah supaya Anda bisa belajar menjalankan tugas
          Sekretaris RT dengan rapi, tenang, dan ramah untuk warga sepuh.
        </p>
        <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold">
          Progres checklist belajar: {doneCount} / {CHECKLIST_TUGAS_SEKRETARIS.length} tugas dicentang
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "tugas" as const, label: "Tugas & Checklist", icon: CheckSquare },
          { id: "syarat" as const, label: "Kamus Syarat Surat", icon: FileSearch },
          { id: "tata" as const, label: "Penomoran & 5 Buku Wajib", icon: BookOpen },
          { id: "lansia" as const, label: "Panduan Ramah Lansia", icon: HeartHandshake },
          { id: "wa" as const, label: "Template Chat WA", icon: MessageSquareText },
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
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "tugas" && (
        <div className="space-y-5">
          {!canEditChecklist && (
            <RoleNoticeBanner
              variant="readonly"
              title={`Checklist Khusus Sekretaris — Mode Baca (${role})`}
              description="Anda tetap dapat membaca seluruh panduan tugas, Kamus Syarat Surat, Panduan Ramah Lansia, dan menyalin Template Chat WA untuk membantu saat dibutuhkan."
            />
          )}
          {(["Harian", "Mingguan", "Bulanan", "Tahunan & Khusus"] as const).map(
            (grup) => {
              const items = CHECKLIST_TUGAS_SEKRETARIS.filter((i) => i.grup === grup);
              return (
                <section
                  key={grup}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <h2 className="mb-3 text-base font-extrabold text-emerald-900">
                    Tugas {grup}
                  </h2>
                  <div className="space-y-2.5">
                    {items.map((item) => {
                      const done = !!checkedMap[item.id];
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={!canEditChecklist}
                          onClick={() => toggleCheck(item.id)}
                          className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                            done
                              ? "border-emerald-300 bg-emerald-50"
                              : "border-slate-200 bg-slate-50"
                          } ${canEditChecklist ? "hover:border-emerald-400" : "cursor-default opacity-90"}`}
                        >
                          {done ? (
                            <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                          ) : (
                            <Square className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                          )}
                          <div>
                            <div
                              className={`text-sm font-bold ${
                                done ? "text-emerald-950 line-through" : "text-slate-900"
                              }`}
                            >
                              {item.judul}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-600">
                              {item.keterangan}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            }
          )}
        </div>
      )}

      {tab === "syarat" && (
        <div className="space-y-4">
          <input
            type="text"
            value={searchSyarat}
            onChange={(e) => setSearchSyarat(e.target.value)}
            placeholder="Cari jenis surat (mis. KTP, SKCK, Nikah, Kematian)..."
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium focus:border-emerald-600 focus:outline-none"
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredSyarat.map((s) => (
              <div
                key={s.nama}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <h3 className="text-base font-extrabold text-slate-900">{s.nama}</h3>
                <ul className="mt-2.5 list-disc space-y-1 pl-5 text-sm text-slate-700">
                  {s.perluCek.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-950">
                  Tips Sekretaris: {s.catatanSekretaris}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "tata" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-extrabold text-slate-900">
              Struktur Penomoran Surat Pengantar Resmi
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Aplikasi otomatis membuat format nomor seperti ini setiap kali Anda menyetujui surat:
            </p>
            <div className="mt-4 rounded-xl bg-slate-900 p-4 text-center font-mono text-lg font-extrabold tracking-wide text-emerald-300">
              001 / SP-RT{profil?.nomor_rt || "004"} / RW{profil?.nomor_rw || "002"} / XII / 2026
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
              {[
                { k: "001", v: "Nomor urut surat di tahun berjalan" },
                { k: "SP-RT", v: "Kode Surat Pengantar RT" },
                { k: "RW", v: "Identitas RW induk" },
                { k: "XII", v: "Bulan terbit (angka Romawi I–XII)" },
                { k: "2026", v: "Tahun terbit surat" },
              ].map((b) => (
                <div key={b.k} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="font-mono text-sm font-extrabold text-emerald-800">
                    {b.k}
                  </div>
                  <div className="mt-0.5 text-slate-600">{b.v}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-base font-extrabold text-slate-900">
              5 Buku Administrasi Wajib RT
            </h2>
            <div className="space-y-3">
              {LIMA_BUKU_WAJIB_RT.map((b) => (
                <div
                  key={b.judul}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <div className="font-extrabold text-slate-900">{b.judul}</div>
                  <p className="mt-0.5 text-sm text-slate-700">{b.fungsi}</p>
                  <span className="mt-1.5 inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                    {b.diApp}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "lansia" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {TIPS_RAMAH_LANSIA.map((t, idx) => (
            <div
              key={t.judul}
              className="rounded-2xl border-2 border-rose-100 bg-white p-5 shadow-sm"
            >
              <div className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-rose-100 text-sm font-extrabold text-rose-800">
                {idx + 1}
              </div>
              <h3 className="text-base font-extrabold text-slate-900">{t.judul}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{t.isi}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "wa" && (
        <div className="space-y-4">
          {BANK_TEMPLATE_WA.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-slate-900">
                  {tpl.judul}
                </h3>
                <button
                  type="button"
                  onClick={() => copyTemplate(tpl.id, tpl.isi)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-green-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-green-700"
                >
                  {copiedId === tpl.id ? (
                    <>
                      <Check className="h-4 w-4" />
                      Berhasil Disalin!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Salin Pesan
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-sans text-sm leading-relaxed text-slate-800 border border-slate-200">
                {fillTemplate(tpl.isi)}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

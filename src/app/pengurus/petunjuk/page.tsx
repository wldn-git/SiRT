import Link from "next/link";
import { redirect } from "next/navigation";
import {
  HelpCircle,
  Wallet,
  FileText,
  Megaphone,
  Users,
  NotebookPen,
  Settings,
  ArrowRight,
  MessageCircle,
  BookOpen,
} from "lucide-react";
import { getPengurusSession } from "@/lib/auth";
import { getProfilRT } from "@/lib/db";
import { buildWhatsAppUrl } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface GuideCard {
  title: string;
  badge: string;
  badgeCls: string;
  href: string;
  btnLabel: string;
  icon: typeof Wallet;
  steps: string[];
}

export default async function PetunjukPenggunaanPage() {
  const session = await getPengurusSession();
  if (!session) {
    redirect("/login");
  }

  const profil = await getProfilRT(false);
  const role = session.role;

  const panduanKetua: GuideCard[] = [
    {
      title: "Proses & Cetak Surat Pengantar (Backup Sekretaris)",
      badge: "Mode Backup",
      badgeCls: "bg-sky-100 text-sky-900",
      href: "/pengurus/surat",
      btnLabel: "Buka Layanan Surat",
      icon: FileText,
      steps: [
        "Buka menu Layanan Surat untuk melihat permohonan yang berstatus Menunggu dari warga.",
        "Klik tombol 'Setujui & Buat Nomor' — nomor surat resmi otomatis terbentuk dan tercatat di Buku Agenda.",
        "Klik 'Cetak / PDF A4' untuk mencetak atau menyimpan PDF, lalu klik 'Kabari WA' untuk menghubungi warga.",
        "Bila warga datang langsung tanpa lewat portal, pilih tab 'Buat Surat Baru' lalu pilih nama warga dari daftar.",
      ],
    },
    {
      title: "Posting Pengumuman, Flyer & Berita Duka",
      badge: "Akses Penuh",
      badgeCls: "bg-emerald-100 text-emerald-900",
      href: "/pengurus/notulen",
      btnLabel: "Buka Pengumuman",
      icon: Megaphone,
      steps: [
        "Masuk ke menu Notulen & Kegiatan → tab 'Pengumuman & Kegiatan'.",
        "Isi judul, kategori (mis. Posyandu Lansia, Rapat Warga, atau Sosial/Duka), tanggal, lokasi, dan isi pesan.",
        "Unggah foto/flyer/infografis (opsional — otomatis dikompres agar ringan dibuka di HP warga).",
        "Setelah terbit, klik 'Salin WA Grup' untuk langsung disebarkan ke grup WhatsApp RT.",
      ],
    },
    {
      title: "Data Warga, KK & Notulen Rapat",
      badge: "Mode Backup",
      badgeCls: "bg-sky-100 text-sky-900",
      href: "/pengurus/warga",
      btnLabel: "Buka Data Warga",
      icon: Users,
      steps: [
        "Saat Sekretaris berhalangan, Anda dapat menambah/memperbarui data warga, KK, serta mencatat mutasi (masuk/keluar/meninggal).",
        "Gunakan filter 'Lansia (≥60 thn)' dan 'Perlu Perhatian' untuk memantau warga sepuh beserta kontak darurat keluarganya.",
        "Untuk rapat warga, catat hasil musyawarah di tab 'Buku Notulen Rapat' lalu cetak PDF.",
        "Penghapusan data permanen tetap dibatasi khusus Sekretaris RT agar aman dari salah klik.",
      ],
    },
    {
      title: "Memantau Kas RT & Mengganti Kata Sandi",
      badge: "Pantau & Akun",
      badgeCls: "bg-amber-100 text-amber-900",
      href: "/pengurus/keuangan",
      btnLabel: "Lihat Kas RT",
      icon: Wallet,
      steps: [
        "Di menu Kas & Iuran, Anda dapat melihat saldo kas, pemasukan, pengeluaran, serta status iuran bulanan tiap KK (Mode Lihat Saja).",
        "Perubahan transaksi kas dan checklist iuran dikelola satu pintu oleh Bendahara RT.",
        "Untuk keamanan, segera ganti kata sandi akun Ketua di menu Pengaturan RT → 'Ubah Kata Sandi Akun Ketua'.",
      ],
    },
  ];

  const panduanBendahara: GuideCard[] = [
    {
      title: "Checklist Iuran Bulanan Warga per KK",
      badge: "Otoritas Utama",
      badgeCls: "bg-emerald-100 text-emerald-900",
      href: "/pengurus/keuangan",
      btnLabel: "Kelola Iuran",
      icon: Wallet,
      steps: [
        "Buka menu Kas & Iuran → tab 'Checklist Iuran', lalu pilih bulan/periode yang diinginkan.",
        "Klik tombol 'Tandai Lunas' saat warga membayar — nominal otomatis tercatat masuk ke Buku Kas Masuk.",
        "Untuk warga yang belum membayar, gunakan tombol 'WA' di sebelah kanan untuk mengirim pengingat dengan bahasa santun.",
        "Bila salah klik, tekan 'Batalkan' untuk mengembalikan status menjadi Belum.",
      ],
    },
    {
      title: "Catat Pemasukan & Pengeluaran Kas RT",
      badge: "Otoritas Utama",
      badgeCls: "bg-emerald-100 text-emerald-900",
      href: "/pengurus/keuangan",
      btnLabel: "Buka Buku Kas",
      icon: Wallet,
      steps: [
        "Di menu Kas & Iuran → tab 'Buku Kas Masuk / Keluar', pilih tanggal, jenis (Pemasukan/Pengeluaran), kategori, nominal, dan keterangan.",
        "Klik 'Simpan' — saldo kas di Dashboard Pengurus dan halaman Transparansi Kas di Portal Warga langsung terbarui otomatis.",
        "Gunakan tombol ikon tempat sampah merah hanya jika ada salah input transaksi.",
      ],
    },
    {
      title: "Posting Pengumuman, Info Iuran & Berita Duka",
      badge: "Akses Penuh",
      badgeCls: "bg-emerald-100 text-emerald-900",
      href: "/pengurus/notulen",
      btnLabel: "Buka Pengumuman",
      icon: Megaphone,
      steps: [
        "Buka menu Notulen & Kegiatan → tab 'Pengumuman & Kegiatan'.",
        "Anda dapat memposting pengumuman kegiatan, laporan ringkas iuran, flyer, atau berita duka beserta foto.",
        "Setelah terbit, gunakan tombol 'Salin WA Grup' agar pesan rapi saat dikirim ke grup WhatsApp warga.",
      ],
    },
    {
      title: "Lihat Data Warga, Surat & Ganti Kata Sandi",
      badge: "Lihat & Akun",
      badgeCls: "bg-slate-200 text-slate-800",
      href: "/pengurus/pengaturan",
      btnLabel: "Buka Pengaturan",
      icon: Settings,
      steps: [
        "Menu Data Warga & KK, Layanan Surat, dan Notulen Rapat dapat Anda lihat untuk mencocokkan daftar KK/nomor WA dan memantau status warga (Mode Lihat Saja).",
        "Di menu Pengaturan RT, Anda dapat melihat ringkasan profil RT dan mengganti kata sandi akun Bendahara Anda sendiri.",
        "Jika lupa kata sandi, silakan hubungi Sekretaris RT untuk mengatur ulang.",
      ],
    },
  ];

  const cards = role === "Bendahara" ? panduanBendahara : panduanKetua;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border-2 border-emerald-200 bg-gradient-to-r from-emerald-800 to-teal-700 p-6 text-white shadow">
        <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-100">
          <HelpCircle className="h-3.5 w-3.5" />
          Panduan {role} RT
        </div>
        <h1 className="text-2xl font-extrabold">
          Petunjuk Penggunaan SiRT — RT {profil.nomor_rt} / RW {profil.nomor_rw}
        </h1>
        <p className="mt-1 text-sm text-emerald-100">
          {role === "Bendahara"
            ? "Langkah praktis pengelolaan Kas RT, checklist iuran bulanan, dan publikasi pengumuman warga."
            : role === "Ketua"
            ? "Langkah praktis memantau lingkungan, mem-backup surat pengantar saat Sekretaris berhalangan, dan menyebarkan pengumuman."
            : "Tampilan ringkasan petunjuk untuk Ketua & Bendahara. Untuk panduan lengkap Sekretaris, silakan buka Buku Saku Sekretaris."}
        </p>
      </div>

      {role === "Sekretaris" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4">
          <div className="text-sm font-semibold text-emerald-950">
            Anda login sebagai <strong>Sekretaris RT</strong>. Halaman ini adalah panduan ringkas yang tampil untuk akun Ketua &amp; Bendahara.
          </div>
          <Link
            href="/pengurus/buku-saku"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            <BookOpen className="h-4 w-4" />
            Buka Buku Saku Sekretaris
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <section
              key={card.title}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="text-base font-extrabold text-slate-900 leading-snug">
                      {card.title}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${card.badgeCls}`}
                  >
                    {card.badge}
                  </span>
                </div>
                <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
                  {card.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </div>
              <div className="mt-5 pt-3 border-t border-slate-100">
                <Link
                  href={card.href}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  {card.btnLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>
          );
        })}
      </div>

      {/* Quick Help Footer */}
      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
              <NotebookPen className="h-4 w-4 text-emerald-700" />
              Butuh bantuan teknis atau lupa kata sandi?
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              Hubungi Sekretaris RT ({profil.nama_sekretaris}) melalui WhatsApp untuk bantuan penggunaan aplikasi maupun reset kata sandi akun Anda.
            </p>
          </div>
          <a
            href={buildWhatsAppUrl(
              profil.wa_sekretaris,
              `Assalamualaikum Sekretaris RT ${profil.nomor_rt}/${profil.nomor_rw}, saya (${role} RT) butuh bantuan terkait penggunaan aplikasi SiRT.`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-700"
          >
            <MessageCircle className="h-4 w-4" />
            Hubungi Sekretaris via WA
          </a>
        </div>
      </section>
    </div>
  );
}

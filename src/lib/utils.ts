export const BULAN_ROMAWI = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
];

export const BULAN_INDO = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export const KEPERLUAN_SURAT_OPTIONS = [
  "Pengantar Pembuatan / Perpanjangan KTP",
  "Pengantar Pembuatan / Perubahan KK",
  "Surat Keterangan Domisili",
  "Pengantar SKCK",
  "Pengantar Surat Keterangan Usaha (SKU)",
  "Pengantar Surat Keterangan Tidak Mampu (SKTM)",
  "Pengantar Nikah (Model N1–N4)",
  "Surat Keterangan Kematian",
  "Pengantar Pindah Datang / Keluar",
  "Pengantar Berobat / Rujukan BPJS / Bansos",
  "Lainnya",
];

export const KATEGORI_RENTAN_OPTIONS = [
  "",
  "Lansia Mandiri",
  "Lansia Tinggal Sendiri",
  "Lansia Butuh Pendampingan",
  "Disabilitas",
  "Penerima Bansos",
];

export function hitungUsia(tanggalLahir: string): number {
  if (!tanggalLahir) return 0;
  const birth = new Date(tanggalLahir);
  if (Number.isNaN(birth.getTime())) return 0;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(0, age);
}

export function isLansia(tanggalLahir: string): boolean {
  return hitungUsia(tanggalLahir) >= 60;
}

export function generateNomorSurat(
  urutan: number,
  rt: string,
  rw: string,
  date: Date = new Date()
): string {
  const num = String(urutan).padStart(3, "0");
  const rtClean = String(rt || "004").padStart(3, "0");
  const rwClean = String(rw || "002").padStart(3, "0");
  const roman = BULAN_ROMAWI[date.getMonth()] || "I";
  const year = date.getFullYear();
  return `${num}/SP-RT${rtClean}/RW${rwClean}/${roman}/${year}`;
}

export function formatRupiah(nominal: number): string {
  const safe = Number.isFinite(nominal) ? nominal : 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatTanggalIndo(dateStr?: string | null): string {
  if (!dateStr) return "-";
  const clean = dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
  const parts = clean.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [y, m, d] = parts;
  return `${d} ${BULAN_INDO[m - 1] || ""} ${y}`;
}

export function formatPeriodeIndo(periode: string): string {
  if (!periode) return "-";
  const [y, m] = periode.split("-").map(Number);
  if (!y || !m) return periode;
  return `${BULAN_INDO[m - 1] || m} ${y}`;
}

export function getCurrentPeriode(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function getTodayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function normalizePhoneWA(phone: string): string {
  let cleaned = (phone || "").replace(/\D/g, "");
  if (!cleaned) return "";
  if (cleaned.startsWith("0")) {
    cleaned = "62" + cleaned.slice(1);
  } else if (cleaned.startsWith("8")) {
    cleaned = "62" + cleaned;
  }
  return cleaned;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizePhoneWA(phone);
  const encoded = encodeURIComponent(message);
  if (!normalized) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${normalized}?text=${encoded}`;
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatWaktuIndo(isoStr?: string | null): string {
  if (!isoStr) return "-";
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return isoStr;
  try {
    const formatted = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(d);
    return `${formatted} WIB`;
  } catch {
    return d.toLocaleString("id-ID");
  }
}

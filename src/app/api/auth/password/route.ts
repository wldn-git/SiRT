import { NextResponse } from "next/server";
import { getPengurusSession, hashPassword, verifyPassword } from "@/lib/auth";
import { catatLog, getAkunPengurusByRole, updatePasswordPengurus } from "@/lib/db";

export const runtime = "nodejs";

const VALID_ROLES = ["Sekretaris", "Ketua", "Bendahara"] as const;
type PengurusRole = (typeof VALID_ROLES)[number];

export async function POST(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }

  try {
    const b = await request.json();
    const targetRaw = String(b?.target_role || session.role).trim();
    if (!VALID_ROLES.includes(targetRaw as PengurusRole)) {
      return NextResponse.json({ error: "Akun jabatan tidak valid." }, { status: 400 });
    }
    const targetRole = targetRaw as PengurusRole;
    const passwordLama = String(b?.password_lama || "");
    const passwordBaru = String(b?.password_baru || "").trim();

    if (passwordBaru.length < 5) {
      return NextResponse.json(
        { error: "Kata sandi baru minimal 5 karakter." },
        { status: 400 }
      );
    }

    if (targetRole !== session.role) {
      if (session.role !== "Sekretaris") {
        await catatLog({
          username: session.username,
          role: session.role,
          aksi: "AKSES_DITOLAK",
          modul: "Pengaturan RT",
          deskripsi: `${session.role} (${session.username}) mencoba mengubah kata sandi akun ${targetRole} tanpa izin`,
          request,
        });
        return NextResponse.json(
          { error: "Akses ditolak. Anda hanya boleh mengubah kata sandi akun sendiri." },
          { status: 403 }
        );
      }
    } else {
      if (!passwordLama) {
        return NextResponse.json(
          { error: "Masukkan kata sandi lama Anda terlebih dahulu." },
          { status: 400 }
        );
      }
      const akun = await getAkunPengurusByRole(session.role);
      const valid = verifyPassword(passwordLama, akun?.password_hash || "");
      if (!valid) {
        return NextResponse.json(
          { error: "Kata sandi lama tidak sesuai." },
          { status: 400 }
        );
      }
    }

    await updatePasswordPengurus(targetRole, hashPassword(passwordBaru));

    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "UBAH",
      modul: "Pengaturan RT",
      deskripsi:
        targetRole === session.role
          ? `${session.role} mengubah kata sandi akun sendiri`
          : `Sekretaris mengatur ulang kata sandi akun ${targetRole}`,
      request,
    });

    return NextResponse.json({
      ok: true,
      target_role: targetRole,
      message:
        targetRole === session.role
          ? `Kata sandi akun ${targetRole} berhasil diubah. Akun pengurus lainnya tidak terpengaruh.`
          : `Kata sandi akun ${targetRole} berhasil diatur ulang.`,
    });
  } catch (err) {
    console.error("Update password error:", err);
    return NextResponse.json(
      { error: "Gagal mengubah kata sandi." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import {
  createSessionToken,
  resolveRoleFromUsername,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from "@/lib/auth";
import { catatLog, getAkunPengurusByRole } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const username = String(body?.username || "").trim();
    const password = String(body?.password || "");

    const role = resolveRoleFromUsername(username);
    if (!role) {
      await catatLog({
        username: username || "(kosong)",
        role: "Tidak Dikenal",
        aksi: "LOGIN_GAGAL",
        modul: "Autentikasi",
        deskripsi: `Percobaan login dengan username tidak dikenali: "${username || "(kosong)"}"`,
        request,
      });
      return NextResponse.json(
        { error: "Username tidak dikenali. Gunakan: sekretaris, ketua, atau bendahara." },
        { status: 401 }
      );
    }

    const akun = await getAkunPengurusByRole(role);
    const valid = verifyPassword(password, akun?.password_hash || "");
    if (!valid) {
      await catatLog({
        username: username.toLowerCase(),
        role,
        aksi: "LOGIN_GAGAL",
        modul: "Autentikasi",
        deskripsi: `Percobaan login gagal untuk ${role} (${username.toLowerCase()}): kata sandi salah`,
        request,
      });
      return NextResponse.json(
        { error: "Kata sandi salah. Silakan coba lagi." },
        { status: 401 }
      );
    }

    const token = createSessionToken({ username: username.toLowerCase(), role });
    await catatLog({
      username: username.toLowerCase(),
      role,
      aksi: "LOGIN",
      modul: "Autentikasi",
      deskripsi: `${role} (${username.toLowerCase()}) berhasil login ke Dashboard Pengurus`,
      request,
    });
    const res = NextResponse.json({
      ok: true,
      user: { username: username.toLowerCase(), role },
    });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Terjadi kesalahan saat login." }, { status: 500 });
  }
}

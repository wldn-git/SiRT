import { NextResponse } from "next/server";
import { getPengurusSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { catatLog } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await getPengurusSession();
  if (session) {
    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "LOGOUT",
      modul: "Autentikasi",
      deskripsi: `${session.role} (${session.username}) keluar dari Dashboard Pengurus`,
      request,
    });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

import { NextResponse } from "next/server";
import type { PengurusSession } from "./auth";
import { catatLog } from "./db";

export async function denyRoleAccess(
  session: PengurusSession,
  modul: string,
  aksiTarget: string,
  message: string,
  request?: Request
) {
  await catatLog({
    username: session.username,
    role: session.role,
    aksi: "AKSES_DITOLAK",
    modul,
    deskripsi: `${session.role} (${session.username}) mencoba ${aksiTarget} tanpa wewenang`,
    request,
  });
  return NextResponse.json({ error: message }, { status: 403 });
}

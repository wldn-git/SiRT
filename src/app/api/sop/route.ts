import { NextResponse } from "next/server";
import { denyRoleAccess } from "@/lib/api-guard";
import { getPengurusSession } from "@/lib/auth";
import { catatLog, getDb } from "@/lib/db";
import { PERMISSIONS } from "@/lib/permissions";

export const runtime = "nodejs";

export async function GET() {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  const db = await getDb();
  const rows = await db.all<{ id: string; selesai: number }>(
    "SELECT id, selesai FROM sop_checklist"
  );
  const map: Record<string, boolean> = {};
  for (const r of rows) {
    map[r.id] = r.selesai === 1;
  }
  return NextResponse.json({ data: map });
}

export async function POST(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 });
  }
  if (!PERMISSIONS.sopChecklistEdit(session.role)) {
    return denyRoleAccess(
      session,
      "Buku Saku",
      "mengubah checklist SOP Sekretaris",
      "Akses ditolak. Checklist tugas SOP hanya dapat diubah oleh Sekretaris RT.",
      request
    );
  }
  const b = await request.json();
  const id = String(b?.id || "").trim();
  const selesai = b?.selesai ? 1 : 0;
  if (!id) {
    return NextResponse.json({ error: "ID checklist tidak valid." }, { status: 400 });
  }
  const db = await getDb();
  await db.run(
    `INSERT INTO sop_checklist (id, selesai) VALUES (?, ?)
     ON CONFLICT(id) DO UPDATE SET selesai = excluded.selesai`,
    id,
    selesai
  );
  await catatLog({
    username: session.username,
    role: session.role,
    aksi: "UBAH",
    modul: "Buku Saku",
    deskripsi: `Menandai checklist SOP "${id}" menjadi ${selesai ? "selesai" : "belum selesai"}`,
    request,
  });
  return NextResponse.json({ ok: true });
}

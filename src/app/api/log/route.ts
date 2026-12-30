import { NextResponse } from "next/server";
import { getPengurusSession } from "@/lib/auth";
import { catatLog, getDb, LogAktivitas } from "@/lib/db";

export const runtime = "nodejs";

async function requireSekretaris(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return {
      error: NextResponse.json({ error: "Harus login sebagai pengurus." }, { status: 401 }),
    };
  }
  if (session.role !== "Sekretaris") {
    await catatLog({
      username: session.username,
      role: session.role,
      aksi: "AKSES_DITOLAK",
      modul: "Log Aktivitas",
      deskripsi: `${session.role} (${session.username}) mencoba membuka Log Aktivitas tanpa izin`,
      request,
    });
    return {
      error: NextResponse.json(
        { error: "Akses ditolak. Fitur Log Aktivitas hanya dapat diakses oleh Sekretaris RT." },
        { status: 403 }
      ),
    };
  }
  return { session };
}

export async function GET(request: Request) {
  const check = await requireSekretaris(request);
  if (check.error) return check.error;

  const { searchParams } = new URL(request.url);
  const roleFilter = (searchParams.get("role") || "Semua").trim();
  const modulFilter = (searchParams.get("modul") || "Semua").trim();
  const aksiFilter = (searchParams.get("aksi") || "Semua").trim();
  const q = (searchParams.get("q") || "").trim();
  const limitRaw = Number(searchParams.get("limit") || 200);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(10, limitRaw), 500) : 200;

  const db = await getDb();
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (roleFilter && roleFilter !== "Semua") {
    conditions.push("role = ?");
    params.push(roleFilter);
  }
  if (modulFilter && modulFilter !== "Semua") {
    conditions.push("modul = ?");
    params.push(modulFilter);
  }
  if (aksiFilter && aksiFilter !== "Semua") {
    conditions.push("aksi = ?");
    params.push(aksiFilter);
  }
  if (q) {
    conditions.push("(deskripsi LIKE ? OR username LIKE ? OR modul LIKE ? OR ip_address LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const rows = await db.all<LogAktivitas>(
    `SELECT * FROM log_aktivitas ${where} ORDER BY id DESC LIMIT ?`,
    ...params,
    limit
  );

  const totalLog = Number(
    (await db.get<{ c: number }>("SELECT COUNT(*) as c FROM log_aktivitas"))?.c ?? 0
  );
  const loginGagal = Number(
    (
      await db.get<{ c: number }>(
        "SELECT COUNT(*) as c FROM log_aktivitas WHERE aksi IN ('LOGIN_GAGAL', 'AKSES_DITOLAK')"
      )
    )?.c ?? 0
  );
  const aktivitasKetua = Number(
    (
      await db.get<{ c: number }>(
        "SELECT COUNT(*) as c FROM log_aktivitas WHERE role = 'Ketua'"
      )
    )?.c ?? 0
  );
  const aktivitasBendahara = Number(
    (
      await db.get<{ c: number }>(
        "SELECT COUNT(*) as c FROM log_aktivitas WHERE role = 'Bendahara'"
      )
    )?.c ?? 0
  );

  const getLastLogin = async (role: string) => {
    const row = await db.get<LogAktivitas>(
      "SELECT * FROM log_aktivitas WHERE role = ? AND aksi = 'LOGIN' ORDER BY id DESC LIMIT 1",
      role
    );
    return row ?? null;
  };

  const moduls = (
    await db.all<{ modul: string }>("SELECT DISTINCT modul FROM log_aktivitas ORDER BY modul ASC")
  ).map((r) => r.modul);

  const aksis = (
    await db.all<{ aksi: string }>("SELECT DISTINCT aksi FROM log_aktivitas ORDER BY aksi ASC")
  ).map((r) => r.aksi);

  return NextResponse.json({
    data: rows,
    filters: { moduls, aksis },
    summary: {
      totalLog,
      loginGagal,
      aktivitasKetua,
      aktivitasBendahara,
      lastLogin: {
        Ketua: await getLastLogin("Ketua"),
        Bendahara: await getLastLogin("Bendahara"),
        Sekretaris: await getLastLogin("Sekretaris"),
      },
    },
  });
}

export async function DELETE(request: Request) {
  const check = await requireSekretaris(request);
  if (check.error) return check.error;

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode") || "";
  const days = Number(searchParams.get("days") || 0);
  const db = await getDb();

  if (mode === "all") {
    await db.run("DELETE FROM log_aktivitas");
    await catatLog({
      username: check.session.username,
      role: check.session.role,
      aksi: "HAPUS",
      modul: "Log Aktivitas",
      deskripsi: "Sekretaris membersihkan seluruh riwayat log aktivitas",
      request,
    });
    return NextResponse.json({ ok: true, cleared: "all" });
  }

  if (days > 0) {
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    const res = await db.run("DELETE FROM log_aktivitas WHERE waktu < ?", cutoff);
    await catatLog({
      username: check.session.username,
      role: check.session.role,
      aksi: "HAPUS",
      modul: "Log Aktivitas",
      deskripsi: `Sekretaris menghapus ${res.changes} log yang lebih lama dari ${days} hari`,
      request,
    });
    return NextResponse.json({ ok: true, deleted: res.changes });
  }

  return NextResponse.json({ error: "Parameter tidak valid." }, { status: 400 });
}

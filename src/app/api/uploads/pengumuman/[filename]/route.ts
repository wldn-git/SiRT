import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getMediaFile, isTursoMode } from "@/lib/db";

export const runtime = "nodejs";

const EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ filename: string }> }
) {
  const { filename } = await context.params;
  if (!filename || !/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return NextResponse.json({ error: "Nama file tidak valid." }, { status: 400 });
  }

  const ext = path.extname(filename).toLowerCase();
  const contentType = EXT_TO_MIME[ext];
  if (!contentType) {
    return NextResponse.json({ error: "Tipe file tidak didukung." }, { status: 400 });
  }

  const headers = {
    "Content-Type": contentType,
    "Cache-Control": "public, max-age=31536000, immutable",
  };

  if (isTursoMode()) {
    const media = await getMediaFile(filename);
    if (!media) {
      return NextResponse.json({ error: "Gambar tidak ditemukan." }, { status: 404 });
    }
    return new NextResponse(new Uint8Array(media.buffer), {
      status: 200,
      headers: { ...headers, "Content-Type": media.contentType || contentType },
    });
  }

  const uploadDir = path.join(process.cwd(), "data", "uploads", "pengumuman");
  const filePath = path.join(uploadDir, filename);

  if (!path.resolve(filePath).startsWith(path.resolve(uploadDir) + path.sep)) {
    return NextResponse.json({ error: "Akses tidak diizinkan." }, { status: 403 });
  }

  try {
    const buffer = fs.readFileSync(filePath);
    return new NextResponse(buffer, { status: 200, headers });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "ENOENT") {
      // Fallback check media_files table if present
      const media = await getMediaFile(filename);
      if (media) {
        return new NextResponse(new Uint8Array(media.buffer), {
          status: 200,
          headers: { ...headers, "Content-Type": media.contentType || contentType },
        });
      }
      return NextResponse.json({ error: "Gambar tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ error: "Gagal membaca gambar." }, { status: 500 });
  }
}

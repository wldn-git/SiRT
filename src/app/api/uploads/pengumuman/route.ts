import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { getPengurusSession } from "@/lib/auth";
import { isTursoMode, saveMediaFile } from "@/lib/db";

export const runtime = "nodejs";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function POST(request: Request) {
  const session = await getPengurusSession();
  if (!session) {
    return NextResponse.json(
      { error: "Harus login sebagai pengurus untuk mengunggah gambar." },
      { status: 401 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar tidak ditemukan." },
        { status: 400 }
      );
    }

    const ext = ALLOWED_MIME_TO_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Format gambar harus JPG, PNG, WEBP, atau GIF." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar maksimal 5 MB." },
        { status: 400 }
      );
    }

    const filename = `pengumuman-${Date.now()}-${crypto
      .randomBytes(4)
      .toString("hex")}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    if (isTursoMode()) {
      await saveMediaFile(filename, file.type, buffer);
    } else {
      const uploadDir = path.join(process.cwd(), "data", "uploads", "pengumuman");
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      fs.writeFileSync(path.join(uploadDir, filename), buffer);
    }

    return NextResponse.json(
      {
        ok: true,
        url: `/api/uploads/pengumuman/${filename}`,
        filename,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Upload gambar pengumuman error:", err);
    return NextResponse.json(
      { error: "Gagal mengunggah gambar." },
      { status: 500 }
    );
  }
}

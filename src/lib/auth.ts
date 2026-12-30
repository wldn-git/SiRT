import crypto from "node:crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "sirt_session";
const SECRET =
  process.env.SIRT_SESSION_SECRET || "sirt-local-rt-secret-key-2026-change-me";

export interface PengurusSession {
  username: string;
  role: "Sekretaris" | "Ketua" | "Bendahara";
  exp: number;
}

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  if (!stored || !stored.includes(":")) {
    return plain === stored;
  }
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(plain, salt, 64);
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export function createSessionToken(payload: Omit<PengurusSession, "exp">): string {
  const session: PengurusSession = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 hari
  };
  const data = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", SECRET)
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

export function verifySessionToken(token?: string | null): PengurusSession | null {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  if (!data || !sig) return null;
  try {
    const expected = crypto
      .createHmac("sha256", SECRET)
      .update(data)
      .digest("base64url");
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    const parsed = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    ) as PengurusSession;
    if (!parsed || typeof parsed.exp !== "number" || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function getPengurusSession(): Promise<PengurusSession | null> {
  const store = await cookies();
  const cookie = store.get(SESSION_COOKIE_NAME);
  return verifySessionToken(cookie?.value);
}

export function resolveRoleFromUsername(
  username: string
): "Sekretaris" | "Ketua" | "Bendahara" | null {
  const normalized = username.trim().toLowerCase();
  if (normalized === "sekretaris" || normalized === "admin") return "Sekretaris";
  if (normalized === "ketua" || normalized === "ketuart") return "Ketua";
  if (normalized === "bendahara") return "Bendahara";
  return null;
}

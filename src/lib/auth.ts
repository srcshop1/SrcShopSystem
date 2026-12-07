import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getPasswordHash } from "./store";
import { verifyPassword } from "./password";

/**
 * Yönetici oturumu.
 * - Şifre asla düz metin olarak tutulmaz: veritabanında scrypt hash'i durur.
 * - Oturum çerezi HMAC-SHA256 ile imzalanır ve 8 saat sonra dolar.
 * - Çerez httpOnly + sameSite=lax; HTTPS'te secure.
 */

const COOKIE_NAME = "traproom_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 saat

function sessionSecret(): string {
  const explicit = process.env.ADMIN_SESSION_SECRET;
  if (explicit && explicit.length >= 16) return explicit;

  // Yedek: Supabase anahtarından türetilir. (Dağıtımda ADMIN_SESSION_SECRET önerilir.)
  return createHash("sha256")
    .update(
      [process.env.SUPABASE_SERVICE_ROLE_KEY ?? "", process.env.NEXT_PUBLIC_SUPABASE_URL ?? "", "traproom"]
        .join("|"),
    )
    .digest("hex");
}

function sign(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

export function createSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ exp: Date.now() + SESSION_TTL_MS, jti: randomBytes(12).toString("hex") }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function isValidSessionToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const index = token.lastIndexOf(".");
  if (index <= 0) return false;

  const payload = token.slice(0, index);
  const signature = token.slice(index + 1);
  const expected = sign(payload);

  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: number };
    return typeof parsed.exp === "number" && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export const SESSION_COOKIE = COOKIE_NAME;
export const SESSION_MAX_AGE_SECONDS = Math.floor(SESSION_TTL_MS / 1000);

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return isValidSessionToken(store.get(COOKIE_NAME)?.value);
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function checkAdminPassword(password: string): Promise<boolean> {
  const hash = await getPasswordHash();
  return verifyPassword(password, hash);
}

/* ---------------- giriş denemesi sınırı (bellek içi) ---------------- */

type Attempt = { count: number; resetAt: number };

const globalRef = globalThis as unknown as { __traproomAttempts?: Map<string, Attempt> };

function attempts(): Map<string, Attempt> {
  if (!globalRef.__traproomAttempts) globalRef.__traproomAttempts = new Map();
  return globalRef.__traproomAttempts;
}

const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 8;

export function isRateLimited(key: string): boolean {
  const entry = attempts().get(key);
  if (!entry) return false;
  if (entry.resetAt < Date.now()) {
    attempts().delete(key);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

export function registerFailedAttempt(key: string): void {
  const entry = attempts().get(key);
  if (!entry || entry.resetAt < Date.now()) {
    attempts().set(key, { count: 1, resetAt: Date.now() + WINDOW_MS });
    return;
  }
  entry.count += 1;
}

export function clearAttempts(key: string): void {
  attempts().delete(key);
}

import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { adminUrl } from "@/lib/adminPath";

/**
 * One shared admin password (ADMIN_PASSWORD env var) and a signed, httpOnly
 * session cookie. Enough for a single shop owner; there are no user accounts.
 * The cookie is only sent to the secret admin address (ADMIN_PATH).
 */

const COOKIE_NAME = "admin_session";
const SESSION_SECONDS = 7 * 24 * 60 * 60;

function adminPassword(): string | null {
  return process.env.ADMIN_PASSWORD || null;
}

export function isAdminConfigured(): boolean {
  return adminPassword() !== null;
}

function signingKey(): string {
  // Falls back to the password, so changing ADMIN_PASSWORD also logs out every session.
  return process.env.ADMIN_SESSION_SECRET || `session:${adminPassword()}`;
}

function sign(expiresAt: number): string {
  return createHmac("sha256", signingKey()).update(`admin:${expiresAt}`).digest("base64url");
}

function sameText(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function checkPassword(input: string): boolean {
  const password = adminPassword();
  return password !== null && sameText(input, password);
}

export async function startSession(): Promise<void> {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  (await cookies()).set(COOKIE_NAME, `${expiresAt}.${sign(expiresAt)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: adminUrl(),
    maxAge: SESSION_SECONDS,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete({ name: COOKIE_NAME, path: adminUrl() });
}

export async function isAdmin(): Promise<boolean> {
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  // The expiry check reads the clock; prerendering (also with cookies, for prefetches) must stop first.
  await connection();
  if (!value || !isAdminConfigured()) return false;
  const [expires, signature] = value.split(".");
  const expiresAt = Number(expires);
  if (!signature || !Number.isInteger(expiresAt)) return false;
  if (expiresAt < Date.now() / 1000) return false;
  return sameText(signature, sign(expiresAt));
}

/** Call at the top of every admin Server Action: actions are public endpoints. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) {
    throw new Error("Not logged in. Open the admin address and log in again.");
  }
}

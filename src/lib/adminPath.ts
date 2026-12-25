/**
 * The admin pages are not at /admin. They are only served at a secret path that
 * is set in the ADMIN_PATH environment variable (Vercel → Settings → Environment
 * Variables), so the path is never in this public repository. src/proxy.ts
 * serves the admin at that path and answers /admin with "page not found".
 *
 * ADMIN_PATH: at least 12 letters, digits, "-" or "_", e.g. "rama-stock-7k2m9q".
 * Without a valid ADMIN_PATH the admin cannot be opened at all.
 * The password (ADMIN_PASSWORD) still protects the page; the secret path only hides it.
 */

const VALID = /^[A-Za-z0-9_-]{12,64}$/;

/** The secret path without slashes, or null when ADMIN_PATH is missing or not valid. */
export function adminPath(): string | null {
  const value = (process.env.ADMIN_PATH ?? "").trim().replace(/^\/+|\/+$/g, "");
  return VALID.test(value) && value.toLowerCase() !== "admin" ? value : null;
}

/** "/<secret>", the address the shop owner opens. */
export function adminUrl(): string {
  const path = adminPath();
  if (!path) throw new Error("ADMIN_PATH is not set.");
  return `/${path}`;
}

/** The internal route of the admin pages. It only answers through the secret path. */
export const INTERNAL_ADMIN_ROUTE = "/admin";

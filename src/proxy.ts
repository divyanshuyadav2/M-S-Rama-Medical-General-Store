import { NextResponse, type NextRequest } from "next/server";
import { adminPath, INTERNAL_ADMIN_ROUTE } from "@/lib/adminPath";

/**
 * Hides the admin. "/<ADMIN_PATH>" shows the admin pages (the address bar keeps
 * the secret path); "/admin" itself, and anything under it, answers "page not
 * found" like any address that does not exist. See src/lib/adminPath.ts.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Also covers /admin.rsc, /admin/ and other forms Next.js uses for the same page.
  if (/^\/admin(?:[/.]|$)/i.test(pathname)) {
    return NextResponse.rewrite(new URL("/page-not-found", request.url));
  }

  const secret = adminPath();
  if (secret && pathname === `/${secret}`) {
    const url = request.nextUrl.clone();
    url.pathname = INTERNAL_ADMIN_ROUTE;
    const response = NextResponse.rewrite(url);
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Referrer-Policy", "no-referrer");
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  return NextResponse.next();
}

export const config = {
  // Every address except the home page and Next.js's own files: the home page stays fully static.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).+)"],
};

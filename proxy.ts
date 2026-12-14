import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

// Guards every CMS page and admin API route. Route handlers check again
// (lib/admin-api.ts) so a matcher mistake can never expose writes.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const forwarded = new Headers(request.headers);
  forwarded.set("x-site-studio", "end");
  const publicStudio = pathname.split("/")[1];
  if (publicStudio === "muttam") forwarded.set("x-site-studio", "muttom");
  if (!pathname.startsWith("/admin") && !pathname.startsWith("/api/admin")) {
    return NextResponse.next({ request: { headers: forwarded } });
  }
  const authed = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname === "/admin") {
    return authed
      ? NextResponse.redirect(new URL("/admin/dashboard", request.url))
      : NextResponse.next();
  }
  if (pathname === "/api/admin/login") return NextResponse.next();

  if (!authed) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const login = new URL("/admin", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }
  forwarded.set("x-site-studio", authed);
  return NextResponse.next({ request: { headers: forwarded } });
}

export const config = {
  matcher: ["/((?!_next/|uploads/|favicon.ico).*)"],
};

import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

/** Returns a 401 response when the request has no valid CMS session. */
export async function requireAdmin(req: NextRequest): Promise<NextResponse | null> {
  const ok = await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  return ok ? null : NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

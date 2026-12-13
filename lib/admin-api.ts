import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

/** Returns a 401 response when the request has no valid CMS session. */
export async function requireAdmin(req: NextRequest): Promise<NextResponse | null> {
  const studio = await verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!studio || studio !== req.headers.get("x-site-studio")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const editor = req.headers.get("x-editor-studio");
  if (editor && editor !== studio) {
    return NextResponse.json({ error: "Your studio changed. Reload the editor before saving." }, { status: 409 });
  }
  return null;
}

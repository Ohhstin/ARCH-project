import { NextResponse, type NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  checkPassword,
  createSessionToken,
  isPasswordConfigured,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  if (!isPasswordConfigured()) {
    return NextResponse.json(
      { error: "CMS_PASSWORD is not set on the server." },
      { status: 503 },
    );
  }
  const body = await req.json().catch(() => ({}));
  if (body?.studio !== "end" && body?.studio !== "muttom") {
    return NextResponse.json({ error: "Choose a studio." }, { status: 400 });
  }
  if (!(await checkPassword(body?.password))) {
    // Small fixed delay slows down password guessing.
    await new Promise((r) => setTimeout(r, 600));
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE, await createSessionToken(body.studio), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  return response;
}

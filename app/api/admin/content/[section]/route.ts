import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-api";
import { saveEmployees, saveProjects } from "@/lib/cms-data";
import { d1Configured } from "@/lib/d1-sql";

const SAVERS = {
  projects: saveProjects,
  team: saveEmployees,
} as const;

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ section: string }> },
) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  const { section } = await params;
  if (!Object.hasOwn(SAVERS, section)) {
    return NextResponse.json({ error: "Unknown section" }, { status: 404 });
  }
  const body = await req.json().catch(() => undefined);
  if (!Array.isArray(body)) {
    return NextResponse.json({ error: "Expected a JSON array" }, { status: 400 });
  }

  try {
    const saved = await SAVERS[section as keyof typeof SAVERS](body);
    revalidatePath("/", "layout");
    return NextResponse.json({ value: saved });
  } catch (err) {
    console.error(`Failed to save ${section}:`, err);
    // Without Cloudflare D1 the CMS writes data/cms-data.json, which is
    // read-only on Vercel. Say so instead of a generic failure.
    const code = (err as NodeJS.ErrnoException)?.code;
    if (!d1Configured() && (code === "EROFS" || code === "EACCES" || code === "EPERM")) {
      return NextResponse.json(
        { error: "This server cannot write files. Set CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_D1_DATABASE_ID and CLOUDFLARE_API_TOKEN in the hosting environment." },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: "Could not save. Check the server logs." }, { status: 500 });
  }
}

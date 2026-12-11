import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-api";
import { saveEmployees, saveProjects } from "@/lib/cms-data";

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
    return NextResponse.json({ error: "Could not save. Check the server logs." }, { status: 500 });
  }
}

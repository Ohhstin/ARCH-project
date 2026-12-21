import { NextRequest, NextResponse } from "next/server";
import { setHeroImage, upsertProject, upsertEmployee } from "@/lib/cms-data";
import type { CmsData } from "@/lib/cms-data";
import { requireAdmin } from "@/lib/admin-api";
import cmsJson from "@/data/cms-data.json";

/**
 * One-time seed endpoint — imports data from the committed cms-data.json into Cloudflare D1.
 * Hit POST /api/admin/seed once after setting the CLOUDFLARE_* variables.
 * Safe to call multiple times (uses upsert).
 */
export async function POST(req: NextRequest) {
  const denied = await requireAdmin(req);
  if (denied) return denied;

  const data = cmsJson as CmsData;

  if (data.heroImage) await setHeroImage(data.heroImage);

  for (const p of data.projects) {
    await upsertProject(p);
  }

  for (const e of data.employees) {
    await upsertEmployee(e);
  }

  return NextResponse.json({
    ok: true,
    seeded: {
      heroImage: !!data.heroImage,
      projects: data.projects.length,
      employees: data.employees.length,
    },
  });
}

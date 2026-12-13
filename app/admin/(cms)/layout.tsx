import { studioNames } from "@/lib/studio";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/admin/shell/app-shell";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CmsLayout({ children }: { children: React.ReactNode }) {
  // proxy.ts already guards these routes; check again so a matcher change can't expose them.
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const studio = await verifySessionToken(token);
  if (!studio) redirect("/admin");

  return <AppShell brand={studioNames[studio]}>{children}</AppShell>;
}

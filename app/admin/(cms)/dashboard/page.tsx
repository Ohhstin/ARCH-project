import { requestStudio } from "@/lib/request-studio";
import { studioNames } from "@/lib/studio";
import Link from "next/link";
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  CircleAlertIcon,
  FolderKanbanIcon,
  ImagesIcon,
  TagsIcon,
  UsersIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { navGroups } from "@/components/admin/shell/nav";
import { getEmployees, getProjects, type Project } from "@/lib/cms-data";

export const metadata = { title: "Overview" };

export default async function DashboardPage() {
  const [projects, team] = await Promise.all([getProjects(), getEmployees()]);

  const withCover = projects.filter((p) => p.imageUrl).length;
  const gallery = projects.reduce((n, p) => n + (p.images?.length ?? 0), 0);
  const classified = projects.filter((p) => p.typology || p.projectType).length;

  const stats = [
    { label: "Projects", value: projects.length, note: `${withCover} with a cover image`, icon: FolderKanbanIcon, href: "/admin/projects" },
    { label: "Gallery images", value: gallery, note: "Across all project pages", icon: ImagesIcon, href: "/admin/projects" },
    { label: "Classified", value: classified, note: "Have a typology or project type", icon: TagsIcon, href: "/admin/projects" },
    { label: "People", value: team.length, note: "On the People page", icon: UsersIcon, href: "/admin/team" },
  ];

  // Each check links to the first project that still needs fixing.
  const projectCheck = (label: string, ok: (p: Project) => unknown) => {
    const todo = projects.filter((p) => !ok(p));
    return { label, ok: todo.length === 0, count: todo.length, href: todo[0] ? `/admin/projects/${todo[0].id}` : "/admin/projects" };
  };
  const checks = [
    { label: "At least one project", ok: projects.length > 0, count: 0, href: "/admin/projects" },
    projectCheck("Every project has a cover image", (p) => p.imageUrl),
    projectCheck("Every project has a description", (p) => p.description),
    projectCheck("Every project has a typology or type", (p) => p.typology || p.projectType),
    { label: "At least one person on the People page", ok: team.length > 0, count: 0, href: "/admin/team" },
  ];
  const done = checks.filter((c) => c.ok).length;

  return (
    <>
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Overview</h1>
        <p className="mt-0.5 text-sm text-muted-foreground">Projects and people on the {studioNames[await requestStudio()]} website.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="group">
            <Card className="h-full transition-colors group-hover:border-foreground/20">
              <CardHeader className="flex flex-row items-center justify-between pb-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">{s.label}</CardTitle>
                <s.icon className="size-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tabular-nums">{s.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{s.note}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-sm">Content checklist</CardTitle>
          <span className="text-xs text-muted-foreground tabular-nums">{done}/{checks.length} done</span>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-dashed">
            {checks.map((c) => (
              <li key={c.label}>
                <Link href={c.href} className="flex items-center gap-3 py-2.5 text-sm hover:text-foreground">
                  {c.ok ? (
                    <CheckCircle2Icon className="size-4 shrink-0 text-emerald-400" aria-label="Done" />
                  ) : (
                    <CircleAlertIcon className="size-4 shrink-0 text-amber-400" aria-label="To do" />
                  )}
                  <span className={c.ok ? "text-muted-foreground line-through decoration-muted-foreground/40" : ""}>{c.label}</span>
                  {!c.ok && c.count > 0 && <span className="text-xs text-muted-foreground tabular-nums">{c.count} to fix</span>}
                  {!c.ok && <ArrowRightIcon className="ml-auto size-3.5 text-muted-foreground" />}
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-sm">Edit the website</CardTitle></CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          {navGroups.slice(1).flatMap((g) => g.items).map((item) => (
            <Link key={item.path} href={item.path} className="flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors hover:bg-muted/40 [&>svg]:size-4 [&>svg]:text-muted-foreground">
              {item.icon}
              {item.title}
              <ArrowRightIcon className="ml-auto !size-3.5" />
            </Link>
          ))}
        </CardContent>
      </Card>
    </>
  );
}

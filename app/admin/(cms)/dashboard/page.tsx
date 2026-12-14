import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRightIcon,
  FolderKanbanIcon,
  ImageIcon,
  ImagesIcon,
  TagsIcon,
  UserRoundIcon,
  UsersIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getEmployees, getProjects } from "@/lib/cms-data";
import { requestStudio } from "@/lib/request-studio";
import { studioNames, studioPath } from "@/lib/studio";

export const metadata = { title: "Overview" };

export default async function DashboardPage() {
  const [studio, projects, team] = await Promise.all([requestStudio(), getProjects(), getEmployees()]);
  const withCover = projects.filter(project => project.imageUrl).length;
  const gallery = projects.reduce((total, project) => total + (project.images?.length ?? 0), 0);
  const classified = projects.filter(project => project.typology || project.projectType).length;
  const portraits = team.filter(person => person.imageUrl).length;
  const stats = [
    { label: "Projects", value: projects.length, note: `${withCover} with a cover image`, icon: FolderKanbanIcon, href: "/admin/projects" },
    { label: "Gallery images", value: gallery, note: "Across all projects", icon: ImagesIcon, href: "/admin/projects" },
    { label: "Classified", value: classified, note: "Projects with a type or typology", icon: TagsIcon, href: "/admin/projects" },
    { label: "People", value: team.length, note: `${portraits} with a portrait`, icon: UsersIcon, href: "/admin/team" },
  ];

  return (
    <>
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Website summary</h1>
        <p className="mt-1 text-sm text-muted-foreground">{studioNames[studio]}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(stat => (
          <Link key={stat.label} href={stat.href} className="group">
            <Card className="h-full transition-colors group-hover:bg-muted/60">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">{stat.label}</CardTitle>
                <stat.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-semibold tabular-nums">{stat.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{stat.note}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <h2 className="font-medium">Projects</h2>
          <a href={studioPath(studio)} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            View projects <ArrowUpRightIcon className="size-4" aria-hidden="true" />
          </a>
        </CardHeader>
        <CardContent>
          {projects.length ? (
            <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {projects.slice(0, 4).map(project => (
                <li key={project.id} className="min-w-0">
                  <Link href={`/admin/projects/${encodeURIComponent(project.id)}`} className="group block">
                    <div className="relative grid aspect-square place-items-center overflow-hidden rounded-lg bg-muted">
                      {project.imageUrl ? (
                        <Image src={project.imageUrl} alt="" fill sizes="(min-width: 1024px) 220px, 45vw"
                          className="object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105" />
                      ) : <ImageIcon className="size-6 text-muted-foreground" aria-hidden="true" />}
                    </div>
                    <p className="mt-2 truncate font-medium group-hover:underline">{project.title}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {[project.typology || project.projectType, project.location].filter(Boolean).join(" · ")}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <p className="text-muted-foreground">No projects published yet.</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <h2 className="font-medium">People</h2>
          <a href={studioPath(studio, "/people")} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            View people <ArrowUpRightIcon className="size-4" aria-hidden="true" />
          </a>
        </CardHeader>
        <CardContent>
          {team.length ? (
            <ul className="grid gap-x-5 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
              {team.slice(0, 6).map(person => {
                const role = person.role.replace(/^\d+\.\s*/, "");
                const name = person.name === "Name of the person" ? "" : person.name;
                return (
                  <li key={person.id} className="flex min-w-0 items-center gap-3">
                    <div className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-muted">
                      {person.imageUrl ? (
                        <Image src={person.imageUrl} alt="" fill sizes="44px" className="object-cover" />
                      ) : <UserRoundIcon className="size-5 text-muted-foreground" aria-hidden="true" />}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{name || role || "Unnamed profile"}</p>
                      {name && role && <p className="truncate text-xs text-muted-foreground">{role}</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : <p className="text-muted-foreground">No people published yet.</p>}
        </CardContent>
      </Card>
    </>
  );
}

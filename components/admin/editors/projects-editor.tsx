"use client";

import { useId, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  ImageIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react";
import type { Project } from "@/lib/cms-data";
import { PROJECT_TYPES, getProjectType } from "@/lib/project-types";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useSectionEditor } from "../editor/use-section-editor";
import {
  EditorHeader,
  FieldRow,
  FieldSection,
  GalleryField,
  ImageField,
  TextAreaField,
  TextField,
} from "../editor/fields";

/** Disciplines and typologies offered by the website's project filters. */
const DISCIPLINES = ["architecture", "interiors", "landscape", "planning", "furniture"];
const TYPOLOGIES = [
  "Private Residential", "Residential Communities", "Commercial and Institutional", "Recreational and Public",
  "Culture", "Education", "Work", "Hospitality", "Residential", "Infrastructure", "Space", "Sports",
  "Health", "Mixed-use", "Lighting", "Furniture", "Consumer Products", "Mobility", "Installations",
];

const projectPath = (p: Project) => `/projects/${encodeURIComponent(p.sourceSlug || p.id)}`;
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Read an uploaded image's pixel size so the site can reserve its aspect ratio. */
function measureImage(url: string): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function DeleteProjectButton({ title, onConfirm, compact }: { title: string; onConfirm: () => void; compact?: boolean }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {compact ? (
          <Button variant="ghost" size="icon-sm" aria-label={`Delete ${title}`} className="text-muted-foreground hover:text-destructive">
            <Trash2Icon />
          </Button>
        ) : (
          <Button variant="destructive" size="lg"><Trash2Icon /> Delete</Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{title || "Untitled"}”?</AlertDialogTitle>
          <AlertDialogDescription>
            The project is removed from the website right away. Uploaded images are kept.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={onConfirm}>Delete project</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ── List ───────────────────────────────────────────────────────────────────

export function ProjectsList({ initial }: { initial: Project[] }) {
  const router = useRouter();
  const ed = useSectionEditor("projects", initial);
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const projects = ed.value;

  const q = query.trim().toLowerCase();
  const rows = projects
    .map((p, index) => ({ p, index }))
    .filter(({ p }) =>
      !q ||
      [p.title, p.location, p.year, p.client, p.status, p.typology, p.projectType, ...(p.disciplines ?? [])]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );

  function move(index: number, dir: -1 | 1) {
    const next = [...projects];
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    ed.setValue(next);
  }

  async function createProject() {
    if (ed.dirty) {
      toast.warning("Publish or discard your list changes first.");
      return;
    }
    setCreating(true);
    const id = crypto.randomUUID();
    const draft: Project = { id, title: "New project", description: "", location: "", imageUrl: "", iconUrl: "", featured: false };
    const saved = await ed.save([draft, ...projects]);
    setCreating(false);
    if (saved) router.push(`/admin/projects/${id}`);
  }

  return (
    <>
      <EditorHeader
        title="Projects"
        description="The order here is the order of the project archive on the home page."
        viewHref="/"
        dirty={ed.dirty}
        saving={ed.saving}
        onSave={() => ed.save()}
        onDiscard={ed.discard}
        actions={
          <Button variant="secondary" size="lg" onClick={createProject} disabled={creating}>
            <PlusIcon /> New project
          </Button>
        }
      />

      <div className="relative max-w-sm">
        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects…" aria-label="Search projects" className="h-9 pl-9" />
      </div>

      <div className="overflow-hidden rounded-xl border">
        {rows.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-muted-foreground">
            {projects.length === 0 ? "No projects yet. Create your first one." : "No projects match your search."}
          </p>
        ) : (
          <ul className="divide-y">
            {rows.map(({ p, index }) => (
              <li key={p.id} className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/30">
                <span className="w-6 shrink-0 text-right text-xs text-muted-foreground tabular-nums">{index + 1}</span>
                <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md bg-muted">
                  {p.imageUrl ? <Image src={p.imageUrl} alt="" fill sizes="64px" className="object-cover" /> : <ImageIcon className="absolute inset-0 m-auto size-4 text-muted-foreground" />}
                </div>
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/projects/${p.id}`} className="block truncate text-sm font-medium hover:underline">
                    {p.title || "Untitled"}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    {[p.typology || p.projectType, p.year, p.location].filter(Boolean).join(" · ") || "No details yet"}
                  </p>
                </div>
                <div className="hidden flex-wrap justify-end gap-1 lg:flex">
                  {(p.disciplines?.length ? p.disciplines : ["architecture"]).map((d) => (
                    <Badge key={d} variant="outline" className="font-normal capitalize">{d}</Badge>
                  ))}
                  {!p.imageUrl && <Badge variant="outline" className="border-amber-500/40 text-amber-400">No cover</Badge>}
                </div>
                <div className="flex shrink-0 items-center">
                  {!q && (
                    <>
                      <Button variant="ghost" size="icon-sm" aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)}><ArrowUpIcon /></Button>
                      <Button variant="ghost" size="icon-sm" aria-label="Move down" disabled={index === projects.length - 1} onClick={() => move(index, 1)}><ArrowDownIcon /></Button>
                    </>
                  )}
                  <Button variant="ghost" size="icon-sm" asChild aria-label={`Edit ${p.title}`}>
                    <Link href={`/admin/projects/${p.id}`}><PencilIcon /></Link>
                  </Button>
                  <DeleteProjectButton compact title={p.title} onConfirm={() => void ed.save(projects.filter((x) => x.id !== p.id))} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

// ── Single project ─────────────────────────────────────────────────────────

function DisciplinesField({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const disciplines = [...new Set(value.map(discipline => discipline === "products" ? "furniture" : discipline))];
  const toggle = (d: string) => onChange(disciplines.includes(d) ? disciplines.filter((x) => x !== d) : [...disciplines, d]);
  return (
    <FieldRow label="Disciplines" help="Furniture entries appear in the Furniture showcase. With none selected, the project is listed under Architecture.">
      <div className="flex flex-wrap gap-2">
        {DISCIPLINES.map((d) => {
          const on = disciplines.includes(d);
          return (
            <Button key={d} type="button" variant={on ? "secondary" : "outline"} size="sm" aria-pressed={on} onClick={() => toggle(d)}
              className={cn(on && "ring-1 ring-foreground/20")}>
              {on && <CheckIcon />} {capitalize(d)}
            </Button>
          );
        })}
      </div>
    </FieldRow>
  );
}

function TypologyField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <FieldRow label="Typology" htmlFor={id} help="Shown as “Typology” on the project page and used by the type filter. Pick a suggestion or type your own.">
      <Input id={id} list={`${id}-list`} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Culture" className="h-9 max-w-lg" />
      <datalist id={`${id}-list`}>
        {TYPOLOGIES.map((t) => <option key={t} value={t} />)}
      </datalist>
    </FieldRow>
  );
}

export function ProjectEditor({ all, id }: { all: Project[]; id: string }) {
  const router = useRouter();
  const ed = useSectionEditor("projects", all);
  const project = ed.value.find((p) => p.id === id);
  const savedProject = all.find((p) => p.id === id);

  if (!project) {
    return (
      <div className="rounded-xl border p-10 text-center">
        <p className="font-medium">This project no longer exists.</p>
        <Button asChild variant="outline" className="mt-4"><Link href="/admin/projects">Back to projects</Link></Button>
      </div>
    );
  }

  const p = project;
  const set = (changes: Partial<Project>) =>
    ed.setValue(ed.value.map((x) => (x.id === id ? { ...x, ...changes } : x)));

  async function setCover(imageUrl: string) {
    if (!imageUrl) return set({ imageUrl, imageWidth: undefined, imageHeight: undefined });
    const size = await measureImage(imageUrl);
    set({ imageUrl, imageWidth: size?.width, imageHeight: size?.height });
  }

  async function remove() {
    const saved = await ed.save(ed.value.filter((x) => x.id !== id));
    if (saved) router.push("/admin/projects");
  }

  return (
    <>
      <EditorHeader
        title={p.title || "Untitled project"}
        description={[p.typology || p.projectType, p.year, p.location].filter(Boolean).join(" · ") || "Add details so visitors can find this project."}
        thumbnail={p.imageUrl}
        dirty={ed.dirty}
        saving={ed.saving}
        onSave={() => ed.save()}
        onDiscard={ed.discard}
        viewHref={savedProject ? projectPath(savedProject) : undefined}
      />

      <Tabs defaultValue="basic" className="gap-6">
        <TabsList>
          <TabsTrigger value="basic">Basic info</TabsTrigger>
          <TabsTrigger value="classification">Facts &amp; filters</TabsTrigger>
          <TabsTrigger value="media">Media</TabsTrigger>
          <TabsTrigger value="page">Page</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="flex flex-col gap-6">
          <FieldSection title="Basic info" description="Shown on the archive card, the project page and the About page.">
            <TextField label="Title" value={p.title} onChange={(title) => set({ title })} />
            <TextField label="Location" placeholder="India, Kochi" value={p.location} onChange={(location) => set({ location })} />
            <TextField label="Year" placeholder="2024" className="w-32" value={p.year ?? ""} onChange={(year) => set({ year })} />
            <TextAreaField label="Description" help="Shown on the project page and the About page. Searchable from the home page." rows={6} value={p.description} onChange={(description) => set({ description })} />
          </FieldSection>
        </TabsContent>

        <TabsContent value="classification" className="flex flex-col gap-6">
          <FieldSection title="Project facts" description="Empty facts are hidden on the project page.">
            <TextField label="Client" value={p.client ?? ""} onChange={(client) => set({ client })} />
            <TextField label="Status" placeholder="Completed" value={p.status ?? ""} onChange={(status) => set({ status })} />
            <TypologyField value={p.typology ?? ""} onChange={(typology) => set({ typology })} />
          </FieldSection>
          <FieldSection title="Filters">
            <FieldRow label="Project type" help="Broad group used by the type filter. Shown as typology when Typology is empty.">
              <Select
                value={p.projectType ?? "none"}
                onValueChange={(v) => set({ projectType: getProjectType(v) })}
              >
                <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {PROJECT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </FieldRow>
            <DisciplinesField value={p.disciplines ?? []} onChange={(disciplines) => set({ disciplines })} />
          </FieldSection>
        </TabsContent>

        <TabsContent value="media" className="flex flex-col gap-6">
          <FieldSection title="Media">
            <ImageField
              label="Cover"
              help="Archive card and first panel of the project page. JPEG, PNG, WebP or AVIF, max 10 MB. Its proportions are kept on the site."
              aspect="aspect-video"
              value={p.imageUrl}
              onChange={(url) => void setCover(url)}
            />
            <GalleryField label="Gallery" help="Extra panels on the project page, in this order." value={p.images ?? []} onChange={(images) => set({ images })} />
          </FieldSection>
        </TabsContent>

        <TabsContent value="page" className="flex flex-col gap-6">
          <FieldSection title="Project page">
            <FieldRow label="Web address" help="Lowercase letters, numbers and dashes. Leave empty to use the project's internal ID.">
              <div className="flex max-w-lg flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="shrink-0 text-sm text-muted-foreground">/projects/</span>
                  <Input
                    value={p.sourceSlug ?? ""}
                    placeholder={slugify(p.title) || p.id}
                    onChange={(e) =>
                      set({
                        // Keep a trailing dash while typing; the server trims it on save.
                        sourceSlug:
                          e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-{2,}/g, "-").replace(/^-/, "") || undefined,
                      })
                    }
                    aria-label="Web address"
                    className="h-9"
                  />
                </div>
                {!p.sourceSlug && slugify(p.title) && (
                  <Button type="button" variant="ghost" size="sm" className="self-start text-muted-foreground" onClick={() => set({ sourceSlug: slugify(p.title) })}>
                    Use “{slugify(p.title)}”
                  </Button>
                )}
              </div>
            </FieldRow>
          </FieldSection>
          <FieldSection title="Danger zone">
            <FieldRow label="Delete project" help="Removes the project from the website. This can't be undone.">
              <DeleteProjectButton title={p.title} onConfirm={remove} />
            </FieldRow>
          </FieldSection>
        </TabsContent>
      </Tabs>
    </>
  );
}

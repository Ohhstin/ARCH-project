"use client";

import { useId, useState, type FormEvent } from "react";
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
import { projectPath } from "@/lib/studio";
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
import { sampleSections } from "@/components/project-story";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useSectionEditor } from "../editor/use-section-editor";
import {
  EditorHeader,
  FieldRow,
  FieldSection,
  GalleryField,
  ImageField,
  ImageInput,
  InlineField,
  ListEditor,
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

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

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

type NewProject = Pick<Project, "title" | "location" | "description" | "iconUrl">;

/** Asks for the title, text and logo before a project is added. */
function NewProjectButton({ busy, onCreate }: { busy: boolean; onCreate: (fields: NewProject) => Promise<void> }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [iconUrl, setIconUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  function changeOpen(next: boolean) {
    if (next) setIconUrl("");
    setOpen(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const value = (name: string) => String(fields.get(name) ?? "").trim();
    // The form stays open, with its text, if saving fails.
    await onCreate({ title: value("title"), location: value("location"), description: value("description"), iconUrl });
  }

  return (
    <AlertDialog open={open} onOpenChange={changeOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="secondary" size="lg"><PlusIcon /> New project</Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto data-[size=default]:max-w-[calc(100%-2rem)] data-[size=default]:sm:max-w-lg">
        <form onSubmit={submit} className="grid gap-4">
          <AlertDialogHeader>
            <AlertDialogTitle>New project</AlertDialogTitle>
            <AlertDialogDescription>
              It appears first on the home page. Add photos and more text on the next screen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid gap-1.5">
            <label htmlFor={`${id}-title`} className="text-sm font-medium">Title</label>
            <Input id={`${id}-title`} name="title" required pattern=".*\S.*" title="Enter a title" autoFocus className="h-9" />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor={`${id}-location`} className="text-sm font-medium">Location <span className="font-normal text-muted-foreground">(optional)</span></label>
            <Input id={`${id}-location`} name="location" placeholder="India, Kochi" className="h-9" />
          </div>
          <div className="grid gap-1.5">
            <label htmlFor={`${id}-description`} className="text-sm font-medium">Description</label>
            <Textarea id={`${id}-description`} name="description" rows={6} placeholder="What the project is, and the idea behind it." />
          </div>
          <div className="grid gap-1.5">
            <p className="text-sm font-medium">Logo <span className="font-normal text-muted-foreground">(optional)</span></p>
            <ImageInput logo value={iconUrl} onChange={setIconUrl} onBusyChange={setUploading} />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel type="button" disabled={busy}>Cancel</AlertDialogCancel>
            <Button type="submit" disabled={busy || uploading}>{busy ? "Adding…" : "Add project"}</Button>
          </AlertDialogFooter>
        </form>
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

  async function createProject(fields: NewProject) {
    if (ed.dirty) {
      toast.warning("Publish or discard your list changes first.");
      return;
    }
    setCreating(true);
    const id = crypto.randomUUID();
    const draft: Project = { id, ...fields, imageUrl: "", featured: false, sections: [] };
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
          <NewProjectButton busy={creating} onCreate={createProject} />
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
    <FieldRow label="Typology" htmlFor={id} help="Shown as the heading when the project is open on the home page, and used by the type filter. Pick a suggestion or type your own.">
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
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="flex flex-col gap-6">
          <FieldSection title="Basic info" description="Shown on the home page and the About page.">
            <TextField label="Title" value={p.title} onChange={(title) => set({ title })} />
            <TextField label="Location" placeholder="India, Kochi" value={p.location} onChange={(location) => set({ location })} />
            <TextField label="Year" placeholder="2024" className="w-32" value={p.year ?? ""} onChange={(year) => set({ year })} />
            <TextAreaField label="Description" help="Shown when the project is open on the home page, and on the About page." rows={6} value={p.description} onChange={(description) => set({ description })} />
            <ImageField logo label="Logo" help="Shown beside the title on the home page. A square PNG with a clear background works best. SVG files are not accepted." value={p.iconUrl} onChange={(iconUrl) => set({ iconUrl })} />
          </FieldSection>
          <FieldSection title="Sections" description="More titled text, shown one at a time after the description when the project is open. Gallery photos appear beside them in the same order.">
            <ListEditor
              items={p.sections ?? sampleSections}
              onChange={(sections) => set({ sections })}
              newItem={() => ({ title: "", text: "" })}
              addLabel="Add section"
              itemTitle={(section) => section.title}
              empty="No sections. Visitors see the description only."
              renderItem={(section, update) => (
                <>
                  <InlineField label="Title" placeholder="Materials and light" value={section.title} onChange={(title) => update({ ...section, title })} />
                  <InlineField label="Text" multiline value={section.text} onChange={(text) => update({ ...section, text })} />
                </>
              )}
            />
          </FieldSection>
        </TabsContent>

        <TabsContent value="classification" className="flex flex-col gap-6">
          <FieldSection title="Project facts" description="Visitors can search for these on the home page.">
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
              help="The project's photo on the home page. JPEG, PNG, WebP or AVIF, max 10 MB. Tall photos are cropped to fit the screen."
              aspect="aspect-video"
              value={p.imageUrl}
              onChange={(url) => void setCover(url)}
            />
            <GalleryField label="Gallery" help="More photos, shown in this order when the project is open on the home page." value={p.images ?? []} onChange={(images) => set({ images })} />
          </FieldSection>
        </TabsContent>

        <TabsContent value="settings" className="flex flex-col gap-6">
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

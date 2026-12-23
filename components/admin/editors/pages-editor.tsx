"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowDownIcon, ArrowUpIcon, Loader2Icon, PlusIcon, Trash2Icon, UploadIcon } from "lucide-react";
import type { Project } from "@/lib/cms-data";
import {
  projectPages,
  projectPhotos,
  type PageLayout,
  type ProjectPage,
  type ProjectSection,
  type TextBlock,
  type TextStyle,
} from "@/lib/project-pages";
import { sampleSections } from "@/components/project-story";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { ACCEPT, FieldSection, ListEditor, uploadImage } from "../editor/fields";

const LAYOUTS: { value: PageLayout; label: string; phone: string }[] = [
  { value: "left", label: "Photo left", phone: "On phones, the photo is above the text." },
  { value: "right", label: "Photo right", phone: "On phones, the photo is below the text." },
  { value: "photo", label: "Photo only", phone: "The photo fills the page." },
  { value: "text", label: "Text only", phone: "The text fills the page." },
];

const STYLES: { value: TextStyle; label: string; placeholder: string }[] = [
  { value: "title", label: "Title", placeholder: "Materials and light" },
  { value: "large", label: "Large text", placeholder: "One or two sentences that stand out." },
  { value: "paragraph", label: "Paragraph", placeholder: "Leave an empty line to start a new paragraph." },
];

function LayoutPicker({ value, options = LAYOUTS, onChange }: {
  value: PageLayout;
  options?: typeof LAYOUTS;
  onChange: (layout: PageLayout) => void;
}) {
  return (
    <div className="grid gap-1.5">
      <p className="text-xs font-medium text-muted-foreground">Layout</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Layout">
        {options.map(({ value: layout, label }) => (
          <button key={layout} type="button" aria-pressed={value === layout} onClick={() => onChange(layout)}
            className={cn(
              "flex w-24 flex-col items-center gap-2 rounded-lg border p-2 text-xs text-muted-foreground transition-colors hover:border-foreground/40",
              value === layout && "border-foreground/70 bg-muted text-foreground",
            )}>
            <span aria-hidden="true" className={cn("flex h-9 w-full items-stretch gap-1.5", layout === "right" && "flex-row-reverse")}>
              {layout !== "text" && <span className="flex-[1.3] rounded-sm bg-current opacity-40" />}
              {layout !== "photo" && (
                <span className="flex flex-1 flex-col justify-center gap-1">
                  {["w-1/2", "w-full", "w-full", "w-3/4"].map((width, i) => <span key={i} className={cn("h-0.5 bg-current", width)} />)}
                </span>
              )}
            </span>
            {label}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{LAYOUTS.find((layout) => layout.value === value)?.phone}</p>
    </div>
  );
}

function PhotoPicker({ photos, value, onChange }: {
  photos: string[];
  value?: string;
  onChange: (url: string | undefined) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const choices = value && !photos.includes(value) ? [...photos, value] : photos;

  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    const url = await uploadImage(file);
    setBusy(false);
    if (url) onChange(url);
  }

  const tile = "relative h-14 w-20 shrink-0 overflow-hidden rounded-md border transition-colors hover:border-foreground/40";
  const chosen = "border-foreground ring-2 ring-foreground/60";
  return (
    <div className="grid gap-1.5">
      <p className="text-xs font-medium text-muted-foreground">Photo</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Photo">
        <button type="button" aria-pressed={!value} onClick={() => onChange(undefined)}
          className={cn(tile, "text-xs text-muted-foreground", !value && [chosen, "text-foreground"])}>
          Automatic
        </button>
        {choices.map((url, i) => (
          <button key={url} type="button" aria-label={`Photo ${i + 1}`} aria-pressed={value === url} onClick={() => onChange(url)}
            className={cn(tile, "bg-muted", value === url && chosen)}>
            <Image src={url} alt="" fill sizes="80px" className="object-cover" />
          </button>
        ))}
        <button type="button" disabled={busy} onClick={() => inputRef.current?.click()}
          className={cn(tile, "flex flex-col items-center justify-center gap-1 border-dashed text-xs text-muted-foreground")}>
          {busy ? <Loader2Icon className="size-4 animate-spin" /> : <UploadIcon className="size-4" />}
          {busy ? "Uploading…" : "Upload"}
        </button>
      </div>
      {!value && <p className="text-xs text-muted-foreground">Automatic uses the next gallery photo that no page has chosen.</p>}
      <input ref={inputRef} type="file" accept={ACCEPT} className="hidden"
        onChange={(e) => {
          void upload(e.target.files?.[0]);
          e.target.value = "";
        }} />
    </div>
  );
}

function StyleSelect({ label, value, onChange }: { label: string; value: TextStyle; onChange: (style: TextStyle) => void }) {
  return (
    <Select value={value} onValueChange={(style) => onChange(style as TextStyle)}>
      <SelectTrigger size="sm" className="w-32" aria-label={label}><SelectValue /></SelectTrigger>
      <SelectContent>
        {STYLES.map((style) => <SelectItem key={style.value} value={style.value}>{style.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

function TextBlocks({ blocks, onChange }: { blocks: TextBlock[]; onChange: (blocks: TextBlock[]) => void }) {
  const update = (i: number, changes: Partial<TextBlock>) =>
    onChange(blocks.map((block, j) => (j === i ? { ...block, ...changes } : block)));

  function move(i: number, dir: -1 | 1) {
    const next = [...blocks];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  }

  return (
    <div className="grid gap-2">
      <p className="text-xs font-medium text-muted-foreground">Text</p>
      {blocks.map((block, i) => (
        <div key={i} className="grid gap-2 rounded-md border p-2">
          <div className="flex items-center justify-between gap-2">
            <StyleSelect label={`Style of text ${i + 1}`} value={block.style} onChange={(style) => update(i, { style })} />
            <div className="flex">
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Move text up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUpIcon /></Button>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Move text down" disabled={i === blocks.length - 1} onClick={() => move(i, 1)}><ArrowDownIcon /></Button>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove text" className="text-muted-foreground hover:text-destructive"
                onClick={() => onChange(blocks.filter((_, j) => j !== i))}><Trash2Icon /></Button>
            </div>
          </div>
          <Textarea aria-label={`Text ${i + 1}`} value={block.text} rows={block.style === "paragraph" ? 4 : 1}
            placeholder={STYLES.find((style) => style.value === block.style)?.placeholder}
            onChange={(e) => update(i, { text: e.target.value })}
            className={cn(block.style === "title" && "min-h-9 uppercase", block.style === "large" && "min-h-12 text-lg md:text-lg")} />
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        {STYLES.map((style) => (
          <Button key={style.value} type="button" variant="outline" size="sm" onClick={() => onChange([...blocks, { style: style.value, text: "" }])}>
            <PlusIcon /> {style.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** A small picture of the page as it looks on a computer. */
function PagePreview({ page }: { page: ProjectPage }) {
  const blocks = page.blocks.filter((block) => block.text.trim());
  const layout = blocks.length ? page.layout : "photo";
  return (
    <div className="grid content-start gap-1.5">
      <p className="text-xs font-medium text-muted-foreground">Preview</p>
      <div className={cn("flex aspect-[16/9] gap-3 overflow-hidden rounded-md border bg-white p-3 text-black", layout === "right" && "flex-row-reverse")}>
        {layout !== "text" && (
          <div className={cn("relative", layout === "photo" ? "w-full" : "w-[56%] shrink-0", !page.photo && "bg-neutral-300")}>
            {page.photo && <Image src={page.photo} alt="" fill sizes="320px"
              className={cn("object-contain", layout === "left" && "object-left-top", layout === "right" && "object-right-top")} />}
          </div>
        )}
        {layout !== "photo" && (
          <div className="min-w-0 flex-1 space-y-1 overflow-hidden whitespace-pre-line break-words">
            {blocks.map((block, i) => (
              <p key={i} className={cn(
                block.style === "title" && "text-[7px] uppercase text-neutral-500",
                block.style === "large" && "text-[11px] leading-tight",
                block.style === "paragraph" && "text-[7px] leading-normal",
              )}>{block.text}</p>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Chooses the photo, layout and text of every page in an opened project. */
export function PagesEditor({ project, onChange }: { project: Project; onChange: (sections: ProjectSection[]) => void }) {
  const sections = project.sections ?? sampleSections;
  const intro: ProjectSection = sections.find((section) => section.intro) ?? { intro: true, layout: "left", blocks: [], descriptionStyle: "large" };
  const rest = sections.filter((section) => !section.intro);
  const photos = projectPhotos(project);
  const pages = projectPages(project, sections);
  const leftOver = pages.length - 1 - rest.length;
  const columns = "grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]";

  return (
    <>
      <FieldSection title="First page" description="Shows the cover, typology and description. Edit those under Media, Facts & filters and Basic info.">
        <div className={cn(columns, "px-5 py-5")}>
          <div className="grid content-start gap-5">
            <LayoutPicker value={intro.layout} options={LAYOUTS.slice(0, 2)} onChange={(layout) => onChange([{ ...intro, layout }, ...rest])} />
            <div className="grid gap-1.5">
              <p className="text-xs font-medium text-muted-foreground">Description style</p>
              <StyleSelect label="Description style" value={intro.descriptionStyle ?? "large"}
                onChange={(descriptionStyle) => onChange([{ ...intro, descriptionStyle }, ...rest])} />
            </div>
          </div>
          <PagePreview page={pages[0]} />
        </div>
      </FieldSection>

      <FieldSection title="More pages" description="Shown one at a time, in this order, after the first page.">
        <ListEditor
          items={rest}
          onChange={(next) => onChange([intro, ...next])}
          newItem={(): ProjectSection => ({ layout: "left", blocks: [{ style: "title", text: "" }, { style: "paragraph", text: "" }] })}
          addLabel="Add page"
          itemTitle={(section) => section.blocks.find((block) => block.text.trim())?.text ?? (section.layout === "photo" ? "Photo" : "")}
          empty="No more pages. Visitors see the first page and any gallery photos."
          renderItem={(section, update, i) => (
            <div className={columns}>
              <div className="grid content-start gap-5">
                <LayoutPicker value={section.layout} onChange={(layout) => update({ ...section, layout })} />
                {section.layout !== "text" && <PhotoPicker photos={photos} value={section.imageUrl} onChange={(imageUrl) => update({ ...section, imageUrl })} />}
                {section.layout !== "photo" && <TextBlocks blocks={section.blocks} onChange={(blocks) => update({ ...section, blocks })} />}
              </div>
              <PagePreview page={pages[i + 1]} />
            </div>
          )}
        />
        {leftOver > 0 && (
          <p className="px-5 py-4 text-sm text-muted-foreground">
            {leftOver === 1 ? "1 gallery photo isn't" : `${leftOver} gallery photos aren't`} on a page yet, so {leftOver === 1 ? "it gets its" : "each gets its"} own page at the end.
          </p>
        )}
      </FieldSection>
    </>
  );
}

"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { useStudio } from "@/components/studio-context";
import { studioPath } from "@/lib/studio";
import Image from "next/image";
import { toast } from "sonner";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ExternalLinkIcon,
  ImageIcon,
  Loader2Icon,
  PlusIcon,
  Trash2Icon,
  UploadIcon,
  XIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// ── Page header ────────────────────────────────────────────────────────────

export function EditorHeader({
  title,
  description,
  viewHref,
  dirty,
  saving,
  onSave,
  onDiscard,
  thumbnail,
  actions,
}: {
  title: string;
  description?: string;
  /** Path on the public site, without the studio: it is added here. */
  viewHref?: string;
  dirty: boolean;
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
  thumbnail?: string;
  actions?: ReactNode;
}) {
  const studio = useStudio();
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div className="flex min-w-0 items-center gap-4">
        {thumbnail !== undefined && (
          <div className="relative size-14 shrink-0 overflow-hidden rounded-md bg-muted">
            {thumbnail ? (
              <Image src={thumbnail} alt="" fill sizes="56px" className="object-cover" />
            ) : (
              <ImageIcon className="absolute inset-0 m-auto size-5 text-muted-foreground" />
            )}
          </div>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-xl font-semibold tracking-tight">{title}</h1>
            {dirty && (
              <Badge variant="outline" className="border-amber-500/40 text-amber-400">
                Unsaved
              </Badge>
            )}
          </div>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {actions}
        {viewHref && (
          <Button variant="ghost" size="lg" asChild>
            <a href={studioPath(studio, viewHref)} target="_blank" rel="noopener noreferrer">
              <ExternalLinkIcon /> View page
            </a>
          </Button>
        )}
        <Button variant="outline" size="lg" onClick={onDiscard} disabled={!dirty || saving}>
          Discard
        </Button>
        <Button size="lg" onClick={onSave} disabled={!dirty || saving} title="Save (Ctrl/⌘ + S)">
          {saving && <Loader2Icon className="animate-spin" />}
          {saving ? "Publishing…" : "Publish"}
        </Button>
      </div>
    </div>
  );
}

// ── Layout ─────────────────────────────────────────────────────────────────

/** Titled group of field rows, separated like a settings page. */
export function FieldSection({
  title,
  description,
  children,
  aside,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="rounded-xl border bg-card/40">
      <header className="flex items-start justify-between gap-4 border-b border-dashed px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {aside}
      </header>
      <div className="divide-y divide-dashed">{children}</div>
    </section>
  );
}

/** Label + help on the left, control on the right (stacks on mobile). */
export function FieldRow({
  label,
  help,
  htmlFor,
  children,
}: {
  label: string;
  help?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-3 px-5 py-5 md:grid-cols-[minmax(180px,2fr)_5fr] md:gap-8">
      <div>
        <label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
        </label>
        {help && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{help}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

// ── Controls ───────────────────────────────────────────────────────────────

export function TextField({
  label,
  help,
  value,
  onChange,
  placeholder,
  type = "text",
  maxLength,
  className,
}: {
  label: string;
  help?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  maxLength?: number;
  className?: string;
}) {
  const id = useId();
  return (
    <FieldRow label={label} help={help} htmlFor={id}>
      <Input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
        className={cn("h-9 max-w-lg", className)}
      />
    </FieldRow>
  );
}

export function TextAreaField({
  label,
  help,
  value,
  onChange,
  placeholder,
  rows = 4,
}: {
  label: string;
  help?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  const id = useId();
  return (
    <FieldRow label={label} help={help} htmlFor={id}>
      <Textarea
        id={id}
        value={value}
        rows={rows}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="max-w-2xl leading-relaxed"
      />
      <p className="mt-1.5 text-right text-xs text-muted-foreground tabular-nums max-w-2xl">
        {value.length} characters
      </p>
    </FieldRow>
  );
}

export function SwitchField({
  label,
  help,
  checked,
  onChange,
}: {
  label: string;
  help?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <FieldRow label={label} help={help} htmlFor={id}>
      <div className="flex h-9 items-center gap-3">
        <Switch id={id} checked={checked} onCheckedChange={onChange} />
        <span className="text-sm text-muted-foreground">{checked ? "On" : "Off"}</span>
      </div>
    </FieldRow>
  );
}

// ── Images ─────────────────────────────────────────────────────────────────

// Vercel rejects request bodies over ~4.5 MB before our route runs (a plain
// "413" with no JSON), so large photos are shrunk in the browser first.
const SAFE_UPLOAD_BYTES = 3.5 * 1024 * 1024;
const MAX_EDGE = 2800;

async function shrinkImage(file: File): Promise<File> {
  if (file.size <= SAFE_UPLOAD_BYTES || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.88, 0.78, 0.66]) {
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
      if (blob && blob.size <= SAFE_UPLOAD_BYTES) {
        return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
      }
    }
  } catch {
    // fall through and upload the original
  }
  return file;
}

export async function uploadImage(original: File): Promise<string | null> {
  const file = await shrinkImage(original);
  const fd = new FormData();
  fd.append("file", file);
  let res: Response;
  try {
    res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  } catch {
    toast.error("Upload failed", { description: "Could not reach the server. Check your connection." });
    return null;
  }
  const body = await res.json().catch(() => ({}));
  if (res.status === 401) {
    toast.error("Your session expired. Sign in again.");
    return null;
  }
  if (!res.ok) {
    const fallback = res.status === 413 ? "That image is too large. Try a smaller one." : res.statusText;
    toast.error("Upload failed", { description: body.error ?? fallback });
    return null;
  }
  return body.url as string;
}

export const ACCEPT = "image/jpeg,image/png,image/webp,image/avif,image/gif";

export function ImageInput({
  value,
  onChange,
  aspect = "aspect-[4/3]",
  logo,
  onBusyChange,
  className,
}: {
  value: string;
  onChange: (url: string) => void;
  aspect?: string;
  /** Small and uncropped, on white like the public site. */
  logo?: boolean;
  onBusyChange?: (busy: boolean) => void;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  async function handle(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    onBusyChange?.(true);
    const url = await uploadImage(file);
    setBusy(false);
    onBusyChange?.(false);
    if (url) onChange(url);
  }

  return (
    <div className={cn("flex flex-wrap items-end gap-4", className)}>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handle(e.dataTransfer.files[0]);
        }}
        aria-label={value ? "Replace image" : "Upload image"}
        className={cn(
          "group relative overflow-hidden rounded-lg border bg-muted/40 transition-colors hover:border-foreground/30",
          logo ? "aspect-square w-24" : ["w-56", aspect],
          logo && value && "bg-white",
          dragging && "border-foreground/60 bg-muted",
        )}
      >
        {value ? (
          <Image src={value} alt="" fill sizes={logo ? "96px" : "224px"} className={logo ? "object-contain p-2" : "object-cover"} />
        ) : (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <UploadIcon className="size-4" />
            {logo ? "Logo" : "Drop image or click"}
          </span>
        )}
        {busy && (
          <span className="absolute inset-0 flex items-center justify-center bg-background/70">
            <Loader2Icon className="size-5 animate-spin" />
          </span>
        )}
      </button>
      <div className="flex flex-col gap-2">
        <Button type="button" variant="outline" onClick={() => inputRef.current?.click()} disabled={busy}>
          <UploadIcon /> {value ? "Replace" : "Upload"}
        </Button>
        {value && (
          <Button type="button" variant="ghost" onClick={() => onChange("")} disabled={busy} className="text-muted-foreground">
            <XIcon /> Remove
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => {
          void handle(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

export function ImageField({
  label,
  help = "JPEG, PNG, WebP or AVIF. Max 10 MB.",
  value,
  onChange,
  aspect,
  logo,
}: {
  label: string;
  help?: string;
  value: string;
  onChange: (url: string) => void;
  aspect?: string;
  logo?: boolean;
}) {
  return (
    <FieldRow label={label} help={help}>
      <ImageInput value={value} onChange={onChange} aspect={aspect} logo={logo} />
    </FieldRow>
  );
}

export function GalleryField({
  label,
  help,
  value,
  onChange,
}: {
  label: string;
  help?: string;
  value: string[];
  onChange: (urls: string[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    const urls: string[] = [];
    for (const file of Array.from(files)) {
      const url = await uploadImage(file);
      if (url) urls.push(url);
    }
    setBusy(false);
    onChange([...value, ...urls]);
  }

  function move(i: number, dir: -1 | 1) {
    const next = [...value];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  }

  return (
    <FieldRow label={label} help={help}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {value.map((url, i) => (
          <div key={url} className="group relative aspect-[4/3] overflow-hidden rounded-lg border bg-muted">
            <Image src={url} alt="" fill sizes="200px" className="object-cover" />
            <div className="absolute inset-x-1 bottom-1 flex justify-between opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
              <div className="flex gap-1">
                <Button type="button" size="icon-xs" variant="secondary" aria-label="Move left" disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUpIcon className="-rotate-90" />
                </Button>
                <Button type="button" size="icon-xs" variant="secondary" aria-label="Move right" disabled={i === value.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDownIcon className="-rotate-90" />
                </Button>
              </div>
              <Button type="button" size="icon-xs" variant="secondary" aria-label="Remove image" onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Trash2Icon />
              </Button>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="flex aspect-[4/3] flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed text-xs text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
        >
          {busy ? <Loader2Icon className="size-4 animate-spin" /> : <PlusIcon className="size-4" />}
          {busy ? "Uploading…" : "Add images"}
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => {
          void addFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </FieldRow>
  );
}

// ── Repeatable lists ───────────────────────────────────────────────────────

export function ListEditor<T>({
  items,
  onChange,
  newItem,
  addLabel,
  itemTitle,
  renderItem,
  empty = "Nothing here yet.",
}: {
  items: T[];
  onChange: (items: T[]) => void;
  newItem: () => T;
  addLabel: string;
  itemTitle: (item: T, index: number) => string;
  renderItem: (item: T, update: (next: T) => void, index: number) => ReactNode;
  empty?: string;
}) {
  function move(i: number, dir: -1 | 1) {
    const next = [...items];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  }

  return (
    <div className="space-y-3 px-5 py-5">
      {items.length === 0 && <p className="text-sm text-muted-foreground">{empty}</p>}
      {items.map((item, i) => (
        <div key={i} className="rounded-lg border bg-background/40">
          <div className="flex items-center justify-between gap-2 border-b border-dashed px-4 py-2">
            <p className="truncate text-sm font-medium">
              <span className="mr-2 text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              {itemTitle(item, i) || <span className="text-muted-foreground">Untitled</span>}
            </p>
            <div className="flex shrink-0 gap-1">
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                <ArrowUpIcon />
              </Button>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}>
                <ArrowDownIcon />
              </Button>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Remove" className="text-muted-foreground hover:text-destructive" onClick={() => onChange(items.filter((_, j) => j !== i))}>
                <Trash2Icon />
              </Button>
            </div>
          </div>
          <div className="space-y-3 p-4">
            {renderItem(item, (next) => onChange(items.map((x, j) => (j === i ? next : x))), i)}
          </div>
        </div>
      ))}
      <Button type="button" variant="outline" onClick={() => onChange([...items, newItem()])}>
        <PlusIcon /> {addLabel}
      </Button>
    </div>
  );
}

/** Compact labelled input for use inside ListEditor items. */
export function InlineField({
  label,
  value,
  onChange,
  multiline,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {multiline ? (
        <Textarea id={id} value={value} rows={3} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <Input id={id} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="h-9" />
      )}
    </div>
  );
}

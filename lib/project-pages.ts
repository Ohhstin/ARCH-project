// The pages of an opened project: which photo each one shows, where the photo
// sits, and how its text is styled. Shared by the CMS and the public site.

export const PAGE_LAYOUTS = ["left", "right", "text", "photo"] as const;
/** Where the photo sits. On upright phones, left is above the text and right is below it. */
export type PageLayout = (typeof PAGE_LAYOUTS)[number];

export const TEXT_STYLES = ["title", "large", "paragraph"] as const;
export type TextStyle = (typeof TEXT_STYLES)[number];

export interface TextBlock {
  style: TextStyle;
  text: string;
}

export interface ProjectSection {
  /** Marks the first page, which always shows the cover, typology and description. */
  intro?: true;
  layout: PageLayout;
  /** Undefined shows the next gallery photo that no page has claimed. */
  imageUrl?: string;
  blocks: TextBlock[];
  /** Intro only: how the description is styled. */
  descriptionStyle?: TextStyle;
}

const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");

function oneOf<T extends string>(options: readonly T[], v: unknown, fallback: T): T {
  return options.includes(v as T) ? (v as T) : fallback;
}

function textBlocks(raw: Record<string, unknown>): TextBlock[] {
  // Sections saved before layouts existed hold one title and one text.
  const list = Array.isArray(raw.blocks)
    ? raw.blocks
    : [{ style: "title", text: raw.title }, { style: "paragraph", text: raw.text }];
  return list
    .map((block) => ({ style: oneOf(TEXT_STYLES, block?.style, "paragraph"), text: clean(block?.text) }))
    .filter((block) => block.text);
}

/** Undefined means never edited, so an emptied list must stay an empty list. */
export function normalizeSections(input: unknown): ProjectSection[] | undefined {
  if (!Array.isArray(input)) return undefined;
  let intro: ProjectSection | undefined;
  const pages: ProjectSection[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== "object") continue;
    const layout = oneOf(PAGE_LAYOUTS, raw.layout, "left");
    if (raw.intro === true) {
      intro ??= {
        intro: true,
        layout: layout === "right" ? "right" : "left",
        blocks: [],
        descriptionStyle: oneOf(TEXT_STYLES, raw.descriptionStyle, "large"),
      };
      continue;
    }
    const imageUrl = layout === "text" ? "" : clean(raw.imageUrl);
    const blocks = textBlocks(raw);
    if (!imageUrl && !blocks.length && layout !== "photo") continue;
    pages.push({ layout, blocks, ...(imageUrl && { imageUrl }) });
  }
  return intro ? [intro, ...pages] : pages;
}

export interface ProjectPage {
  layout: PageLayout;
  photo?: string;
  /** The photo already appears on an earlier page. */
  repeated: boolean;
  blocks: TextBlock[];
}

interface PageSource {
  imageUrl: string;
  images?: string[];
  typology?: string;
  projectType?: string;
  description: string;
}

export function projectPhotos(project: Pick<PageSource, "imageUrl" | "images">): string[] {
  return [...new Set([project.imageUrl, ...(project.images ?? [])].filter(Boolean))];
}

/** Every page in order: the intro, the sections, then a page for each photo left over. */
export function projectPages(project: PageSource, sections: ProjectSection[]): ProjectPage[] {
  const photos = projectPhotos(project);
  const intro = sections.find((section) => section.intro);
  const rest = sections.filter((section) => !section.intro);
  const claimed = new Set(rest.map((section) => section.layout !== "text" && section.imageUrl));
  const free = photos.slice(1).filter((photo) => !claimed.has(photo));
  const shown = new Set(photos.slice(0, 1));

  const pages: ProjectPage[] = [{
    layout: intro?.layout ?? "left",
    photo: photos[0],
    repeated: false,
    blocks: [
      { style: "title", text: project.typology || project.projectType || "Overview" },
      { style: intro?.descriptionStyle ?? "large", text: project.description || "Project description coming soon." },
    ],
  }];
  for (const section of rest) {
    if (section.layout === "text") {
      pages.push({ layout: "text", repeated: false, blocks: section.blocks });
      continue;
    }
    const photo = section.imageUrl || free.shift() || photos[0];
    pages.push({
      layout: section.layout,
      photo,
      repeated: Boolean(photo && shown.has(photo)),
      blocks: section.layout === "photo" ? [] : section.blocks,
    });
    if (photo) shown.add(photo);
  }
  for (const photo of free) pages.push({ layout: "photo", photo, repeated: false, blocks: [] });
  return pages;
}

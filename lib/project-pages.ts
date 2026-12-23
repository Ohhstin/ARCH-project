// The pages of an opened project: which photo each one shows and how its text
// is styled. Shared by the CMS and the public site.

export const TEXT_STYLES = ["title", "large", "paragraph"] as const;
export type TextStyle = (typeof TEXT_STYLES)[number];

export interface TextBlock {
  style: TextStyle;
  text: string;
}

export interface ProjectSection {
  /** Marks the first page, which always shows the typology and description. */
  intro?: true;
  /** Undefined shows the next gallery photo that no page has chosen. */
  imageUrl?: string;
  blocks: TextBlock[];
  /** Intro only: how the description is styled. */
  descriptionStyle?: TextStyle;
}

const clean = (v: unknown) => (typeof v === "string" ? v.trim() : "");

function textStyle(v: unknown, fallback: TextStyle): TextStyle {
  return TEXT_STYLES.includes(v as TextStyle) ? (v as TextStyle) : fallback;
}

function textBlocks(raw: Record<string, unknown>): TextBlock[] {
  // Older sections hold one title and one text.
  const list = Array.isArray(raw.blocks)
    ? raw.blocks
    : [{ style: "title", text: raw.title }, { style: "paragraph", text: raw.text }];
  return list
    .map((block) => ({ style: textStyle(block?.style, "paragraph"), text: clean(block?.text) }))
    .filter((block) => block.text);
}

/** Undefined means never edited, so an emptied list must stay an empty list. */
export function normalizeSections(input: unknown): ProjectSection[] | undefined {
  if (!Array.isArray(input)) return undefined;
  let intro: ProjectSection | undefined;
  const pages: ProjectSection[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== "object") continue;
    if (raw.intro === true) {
      intro ??= { intro: true, blocks: [], descriptionStyle: textStyle(raw.descriptionStyle, "large") };
      continue;
    }
    const imageUrl = clean(raw.imageUrl);
    const blocks = textBlocks(raw);
    if (imageUrl || blocks.length) pages.push({ ...(imageUrl && { imageUrl }), blocks });
  }
  return intro ? [intro, ...pages] : pages;
}

export interface ProjectPage {
  photo?: string;
  /** The photo already appears on an earlier page. */
  repeated: boolean;
  /** Empty when the photo has the page to itself. */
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
  const chosen = new Set(rest.map((section) => section.imageUrl));
  const free = photos.slice(1).filter((photo) => !chosen.has(photo));
  const shown = new Set(photos.slice(0, 1));

  const pages: ProjectPage[] = [{
    photo: photos[0],
    repeated: false,
    blocks: [
      { style: "title", text: project.typology || project.projectType || "Overview" },
      { style: intro?.descriptionStyle ?? "large", text: project.description || "Project description coming soon." },
    ],
  }];
  for (const section of rest) {
    const photo = section.imageUrl || free.shift() || photos[0];
    pages.push({ photo, repeated: Boolean(photo && shown.has(photo)), blocks: section.blocks });
    if (photo) shown.add(photo);
  }
  for (const photo of free) pages.push({ photo, repeated: false, blocks: [] });
  return pages;
}

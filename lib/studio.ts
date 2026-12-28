export type Studio = "end" | "muttom";

export const studioNames = { end: "END Design Lab", muttom: "studio Muttam" } as const;

/** Each studio's name as its wordmark shows it; studio Muttam's is in Malayalam. */
export const studioWords: Record<Studio, { text: string; lang: string; className: string }> = {
  end: { text: "END Design Lab", lang: "en", className: "" },
  muttom: { text: "മുറ്റം", lang: "ml", className: "malayalam" },
};

/** The wordmarks on the opening screen and loader, where studio Muttam's is written in full. */
export const introWords: typeof studioWords = {
  end: studioWords.end,
  muttom: { text: `studio ${studioWords.muttom.text}`, lang: "ml", className: "malayalam-mixed" },
};

/** Opens a project in the home page archive. */
export function projectPath(project: { id: string; sourceSlug?: string }) {
  return "?project=" + encodeURIComponent(project.sourceSlug || project.id);
}

export function studioPath(studio: Studio, path = "/") {
  return "/" + (studio === "muttom" ? "muttam" : studio) + (path === "/" ? "" : path);
}

export type Studio = "end" | "muttom";

export const studioNames = { end: "END Design Lab", muttom: "studio Muttam" } as const;

/** Each studio's name on the opening screen, loader and right dropdown; the header logo is മുറ്റം alone. */
export const studioWords: Record<Studio, { text: string; lang: string; className: string }> = {
  end: { text: "END Design Lab", lang: "en", className: "" },
  muttom: { text: "Studio മുറ്റം", lang: "ml", className: "malayalam-mixed" },
};

/** Opens a project in the home page archive. */
export function projectPath(project: { id: string; sourceSlug?: string }) {
  return "?project=" + encodeURIComponent(project.sourceSlug || project.id);
}

export function studioPath(studio: Studio, path = "/") {
  return "/" + (studio === "muttom" ? "muttam" : studio) + (path === "/" ? "" : path);
}

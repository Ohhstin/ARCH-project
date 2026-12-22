export type Studio = "end" | "muttom";

export const studioNames = { end: "END Design Lab", muttom: "studio Muttam" } as const;

/** Opens a project in the home page archive. */
export function projectPath(project: { id: string; sourceSlug?: string }) {
  return "?project=" + encodeURIComponent(project.sourceSlug || project.id);
}

export function studioPath(studio: Studio, path = "/") {
  return "/" + (studio === "muttom" ? "muttam" : studio) + (path === "/" ? "" : path);
}

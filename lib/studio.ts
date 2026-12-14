export type Studio = "end" | "muttom";

export const studioNames = { end: "END Design Labs", muttom: "Muttam" } as const;

export function studioPath(studio: Studio, path = "/") {
  return "/" + (studio === "muttom" ? "muttam" : studio) + (path === "/" ? "" : path);
}

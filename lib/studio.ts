export type Studio = "end" | "muttom";

export const studioNames = { end: "END Design Labs", muttom: "Muttom" } as const;

export function studioPath(studio: Studio, path = "/") {
  return "/" + studio + (path === "/" ? "" : path);
}

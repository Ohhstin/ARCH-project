import "server-only";
import { headers } from "next/headers";
import type { Studio } from "./studio";

export async function requestStudio(): Promise<Studio> {
  return (await headers()).get("x-site-studio") === "muttom" ? "muttom" : "end";
}

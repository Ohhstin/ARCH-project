"use client";

import { createContext, useContext } from "react";
import { usePathname } from "next/navigation";
import type { Studio } from "@/lib/studio";

export const StudioContext = createContext<Studio>("end");

// /end and /muttam rewrite to the same pages, so a client-side switch between
// them never re-renders the root template that supplies `value`. Read the
// studio from the URL when it names one, and fall back to the server's value
// (unprefixed pages and the CMS, where the session decides the studio).
export function StudioProvider({ value, children }: { value: Studio; children: React.ReactNode }) {
  const prefix = usePathname().split("/")[1];
  const studio = prefix === "muttam" ? "muttom" : prefix === "end" ? "end" : value;
  return <StudioContext.Provider value={studio}>{children}</StudioContext.Provider>;
}

export const useStudio = () => useContext(StudioContext);

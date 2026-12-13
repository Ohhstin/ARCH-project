"use client";

import { createContext, useContext } from "react";
import type { Studio } from "@/lib/studio";

export const StudioContext = createContext<Studio>("end");
export const StudioProvider = StudioContext.Provider;
export const useStudio = () => useContext(StudioContext);

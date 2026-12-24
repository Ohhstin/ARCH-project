"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useStudio } from "@/components/studio-context";
import { toast } from "sonner";
import type { Employee, Project } from "@/lib/cms-data";

export type SectionValues = {
  projects: Project[];
  team: Employee[];
};
export type Section = keyof SectionValues;

/**
 * Local editing state for one content section: tracks unsaved changes,
 * saves with Cmd/Ctrl+S, and warns before leaving with unsaved edits.
 */
export function useSectionEditor<K extends Section>(section: K, initial: SectionValues[K]) {
  const studio = useStudio();
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);

  const save = useCallback(
    async (override?: SectionValues[K]): Promise<SectionValues[K] | null> => {
      setSaving(true);
      try {
        const res = await fetch(`/api/admin/content/${section}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", "x-editor-studio": studio },
          body: JSON.stringify(override ?? value),
        });
        if (res.status === 401) {
          toast.error("Your session expired. Sign in again to save.");
          router.push("/admin");
          return null;
        }
        if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? res.statusText);
        const { value: next } = (await res.json()) as { value: SectionValues[K] };
        // Keep anything typed while this was publishing; it shows as unsaved.
        setValue((current) => (override || current === value ? next : current));
        setSaved(next);
        toast.success("Changes published", { description: "The live site is updated." });
        router.refresh();
        return next;
      } catch (err) {
        toast.error("Could not save", { description: (err as Error).message });
        return null;
      } finally {
        setSaving(false);
      }
    },
    [section, value, router, studio],
  );

  const discard = useCallback(() => setValue(saved), [saved]);

  // Cmd/Ctrl+S to save.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty && !saving) void save();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dirty, saving, save]);

  // Warn before closing the tab with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  return { value, setValue, dirty, saving, save, discard };
}

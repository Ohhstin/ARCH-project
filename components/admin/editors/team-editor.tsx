"use client";

import { useStudio } from "@/components/studio-context";
import { studioPath } from "@/lib/studio";
import type { Employee } from "@/lib/cms-data";
import { useSectionEditor } from "../editor/use-section-editor";
import { EditorHeader, FieldSection, ImageField, InlineField, ListEditor } from "../editor/fields";

export function TeamEditor({ initial }: { initial: Employee[] }) {
  const studio = useStudio();
  const ed = useSectionEditor("team", initial);
  return (
    <>
      <EditorHeader
        title="People"
        description="Listed on the People page in this order."
        viewHref={studioPath(studio, "/people")}
        dirty={ed.dirty}
        saving={ed.saving}
        onSave={() => ed.save()}
        onDiscard={ed.discard}
      />
      <FieldSection title="Thiruvananthapuram studio" aside={<span className="text-sm text-muted-foreground tabular-nums">{ed.value.length}</span>}>
        <ListEditor
          items={ed.value}
          onChange={(team) => ed.setValue(team)}
          newItem={() => ({ id: "", name: "", role: "", bio: "", imageUrl: "" })}
          addLabel="Add person"
          itemTitle={(m) => [m.name, m.role.replace(/^\d+\.\s*/, "")].filter(Boolean).join(" — ")}
          empty="No people yet. The People page stays empty until you add someone."
          renderItem={(m, update) => (
            <div className="grid gap-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <InlineField label="Name" placeholder="Leave empty to show the role instead" value={m.name} onChange={(name) => update({ ...m, name })} />
                <InlineField label="Role" placeholder="Lead Architect" value={m.role} onChange={(role) => update({ ...m, role })} />
              </div>
              <ImageField label="Portrait" aspect="aspect-[3/4]" value={m.imageUrl}
                onChange={(imageUrl) => update({ ...m, imageUrl })} />
              <InlineField label="Bio" multiline placeholder="Shown when the visitor opens this person." value={m.bio} onChange={(bio) => update({ ...m, bio })} />
            </div>
          )}
        />
      </FieldSection>
    </>
  );
}

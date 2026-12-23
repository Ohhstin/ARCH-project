import type { ProjectSection } from "@/lib/project-pages";

/** Shown, and offered for editing in the CMS, until a project's sections are first saved. */
export const sampleSections: ProjectSection[] = [
  {
    layout: "left",
    blocks: [
      { style: "title", text: "Site and layout" },
      { style: "paragraph", text: "The design begins with a walk through the site. Existing trees and paths help shape where people enter, pause, and move between spaces.\n\nA sheltered courtyard brings daylight into the rooms around it. From the entrance, glimpses of the courtyard help visitors find their way through the building." },
    ],
  },
  {
    layout: "left",
    blocks: [
      { style: "title", text: "Materials and light" },
      { style: "paragraph", text: "The material palette pairs textured masonry with timber at doors, windows, and other places people touch. Deep openings cast shadows that change through the day.\n\nCovered edges make space for people to sit outside in sun or rain. Inside, the rooms can host small gatherings or support quieter uses as needs change." },
    ],
  },
];

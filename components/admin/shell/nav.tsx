import type { ReactNode } from "react";
import { FolderKanbanIcon, LayoutGridIcon, UsersIcon } from "lucide-react";

export type SidebarNavItem = {
  title: string;
  path: string;
  icon: ReactNode;
  /** Public page this editor controls, for the "Live page" shortcut. */
  livePath?: string;
  /** Where this content appears on the website. */
  liveNote?: string;
};

export type SidebarNavGroup = { label?: string; items: SidebarNavItem[] };

export const navGroups: SidebarNavGroup[] = [
  {
    items: [{ title: "Overview", path: "/admin/dashboard", icon: <LayoutGridIcon /> }],
  },
  {
    label: "Content",
    items: [
      {
        title: "Projects",
        path: "/admin/projects",
        icon: <FolderKanbanIcon />,
        livePath: "/",
        liveNote: "Shown in the home page archive, on each project page, in the About page studies and in search and filters.",
      },
      {
        title: "People",
        path: "/admin/team",
        icon: <UsersIcon />,
        livePath: "/people",
        liveNote: "Shown on the People page.",
      },
    ],
  },
];

export const navItems = navGroups.flatMap((g) => g.items);

export function findNavItem(pathname: string): SidebarNavItem | undefined {
  return [...navItems]
    .sort((a, b) => b.path.length - a.path.length)
    .find((i) => pathname === i.path || pathname.startsWith(`${i.path}/`));
}

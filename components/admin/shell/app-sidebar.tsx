"use client";

import { useStudio } from "@/components/studio-context";
import { studioNames, studioPath, type Studio } from "@/lib/studio";

import { usePathname, useRouter } from "next/navigation";
import { ExternalLinkIcon, LogOutIcon } from "lucide-react";
import { NavGroup } from "./nav-group";
import { findNavItem, navGroups } from "./nav";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

export function AppSidebar({ brand }: { brand: string }) {
  const pathname = usePathname();
  const studio = useStudio();
  const router = useRouter();
  const active = findNavItem(pathname)?.path;

  async function signOut() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin");
    router.refresh();
  }

  async function switchStudio(next: Studio) {
    if (next === studio) return;
    const response = await fetch("/api/admin/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studio: next }),
    });
    // A full page load, so no screen keeps the other studio's content.
    /* eslint-disable @next/next/no-location-assign-relative-destination */
    if (response.ok) window.location.assign("/admin/dashboard");
    else if (response.status === 401) window.location.assign("/admin");
    /* eslint-enable @next/next/no-location-assign-relative-destination */
  }

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="h-14 justify-center">
        <label className="flex flex-col gap-1 px-2 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
          Switch studio
          <select aria-label={`Switch studio, current studio ${brand}`} value={studio}
            onChange={event => void switchStudio(event.target.value as Studio)}
            className="w-full rounded-md border bg-background px-2 py-2 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-ring">
            <option value="end">{studioNames.end}</option>
            <option value="muttom">{studioNames.muttom}</option>
          </select>
        </label>
      </SidebarHeader>
      <SidebarContent>
        {navGroups.map((group, index) => (
          <NavGroup key={index} {...group} activePath={active} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="sm" className="text-muted-foreground" tooltip="View website">
              <a href={studioPath(studio)} target="_blank" rel="noopener noreferrer">
                <ExternalLinkIcon />
                <span>View website</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton size="sm" className="text-muted-foreground hover:text-destructive" tooltip="Sign out" onClick={signOut}>
              <LogOutIcon />
              <span>Sign out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

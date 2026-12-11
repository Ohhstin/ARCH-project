"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExternalLinkIcon, LogOutIcon } from "lucide-react";
import { LogoIcon } from "./logo";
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
  const router = useRouter();
  const active = findNavItem(pathname)?.path;

  async function signOut() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin");
    router.refresh();
  }

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="h-14 justify-center">
        <SidebarMenuButton asChild size="lg">
          <Link href="/admin/dashboard">
            <LogoIcon className="size-5" />
            <span className="flex flex-col leading-tight">
              <span className="font-semibold">{brand}</span>
              <span className="text-[11px] text-muted-foreground">Content studio</span>
            </span>
          </Link>
        </SidebarMenuButton>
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
              <a href="/" target="_blank" rel="noopener noreferrer">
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

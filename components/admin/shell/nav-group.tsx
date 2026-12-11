import Link from "next/link";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import type { SidebarNavGroup } from "./nav";

export function NavGroup({
  label,
  items,
  activePath,
}: SidebarNavGroup & { activePath?: string }) {
  return (
    <SidebarGroup>
      {label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
      <SidebarMenu>
        {items.map((item) => {
          return (
            <SidebarMenuItem key={item.path}>
              <SidebarMenuButton asChild isActive={item.path === activePath} tooltip={item.title}>
                <Link href={item.path} aria-current={item.path === activePath ? "page" : undefined}>
                  {item.icon}
                  <span>{item.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}

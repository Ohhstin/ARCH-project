"use client";

import { useStudio } from "@/components/studio-context";
import { studioPath } from "@/lib/studio";

import { usePathname } from "next/navigation";
import { ExternalLinkIcon, InfoIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { AppBreadcrumbs } from "./app-breadcrumbs";
import { CustomSidebarTrigger } from "./custom-sidebar-trigger";
import { findNavItem } from "./nav";

export function AppHeader() {
  const studio = useStudio();
  const pathname = usePathname();
  const item = findNavItem(pathname);
  const sub = item && pathname !== item.path ? "Edit" : undefined;

  return (
    <>
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-background/80 px-4 backdrop-blur md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <CustomSidebarTrigger />
        <Separator className="mr-1 h-4 data-[orientation=vertical]:self-center" orientation="vertical" />
        <AppBreadcrumbs page={item} parentHref={sub ? item?.path : undefined} sub={sub} />
      </div>
      {item?.livePath && (
        <Button variant="outline" size="sm" asChild>
          <a href={studioPath(studio, item.livePath)} target="_blank" rel="noopener noreferrer">
            <ExternalLinkIcon /> <span className="hidden sm:inline">Live page</span>
          </a>
        </Button>
      )}
    </header>
    {item?.liveNote && (
      <p className="flex items-start gap-2 border-b bg-muted/30 px-4 py-2 text-xs text-muted-foreground md:px-6">
        <InfoIcon className="mt-px size-3.5 shrink-0" />
        {item.liveNote}
      </p>
    )}
    </>
  );
}

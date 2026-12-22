"use client";

import { useLayoutEffect } from "react";
import { usePathname } from "next/navigation";

// Refreshing any public page returns to the splash, where both studios
// (studio Muttam and END Design Lab) are offered. Only a full reload is caught: links,
// the back button and typed or shared URLs open as normal. The CMS is excluded
// so a refresh never drops an editor out of their work.
// Checked once per document: later client-side navigations must not trigger it.
let checked = false;

export default function RefreshToSplash() {
  const pathname = usePathname();
  useLayoutEffect(() => {
    if (checked) return;
    checked = true;
    if (pathname === "/" || pathname.startsWith("/admin")) return;
    const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (entry?.type === "reload") window.location.replace("/");
  }, [pathname]);
  return null;
}

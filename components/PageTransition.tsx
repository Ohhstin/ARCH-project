"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useLayoutEffect, useRef } from "react";

const StudioNavigation = createContext<(href: string, motion: string) => boolean>(() => false);

export function usePageTransition() {
  return useContext(StudioNavigation);
}

export function PageTransitionProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const pendingCommit = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    pendingCommit.current?.();
  }, [pathname]);

  function navigate(href: string, motion: string) {
    if (!document.startViewTransition || !CSS.supports("view-transition-class: studio-up") ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    // A new choice takes over from a slide that is still running or loading.
    pendingCommit.current?.();

    document.documentElement.style.setProperty("--studio-scroll", `${-window.scrollY}px`);
    const transition = document.startViewTransition({
      types: [motion],
      update: () => new Promise<void>(resolve => {
        // Wait for the destination to commit before capturing the incoming page.
        const timeout = window.setTimeout(finish, 2800);
        function finish() {
          window.clearTimeout(timeout);
          pendingCommit.current = null;
          resolve();
        }
        pendingCommit.current = finish;
        router.push(href);
      }),
    });
    void transition.ready.catch(() => {});
    return true;
  }

  return <StudioNavigation.Provider value={navigate}>{children}</StudioNavigation.Provider>;
}

export default function PageTransition({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`studio-page ${className}`}>{children}</div>;
}

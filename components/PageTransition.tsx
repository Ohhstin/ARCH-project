"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, useRef } from "react";

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [displayChildren, setDisplayChildren] = useState(children);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const prevPathRef = useRef(pathname);

  useEffect(() => {
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      setIsTransitioning(true);
      setDisplayChildren(children);

      const timer = setTimeout(() => {
        setIsTransitioning(false);
      }, 450);

      return () => clearTimeout(timer);
    } else {
      setDisplayChildren(children);
    }
  }, [pathname, children]);

  return (
    <div
      key={pathname}
      className="flex-1 flex flex-col min-h-full page-transition-container"
      style={{
        animation: "pageReveal 450ms cubic-bezier(0.16, 1, 0.3, 1) forwards",
        willChange: "opacity, transform",
      }}
    >
      {/* ── Subtle Top Wipe Progress Accent Bar on Navigation ── */}
      {isTransitioning && (
        <div
          className="fixed top-0 left-0 right-0 h-[2px] bg-black z-50 pointer-events-none"
          style={{
            animation: "navProgress 450ms cubic-bezier(0.16, 1, 0.3, 1) forwards",
          }}
        />
      )}

      {displayChildren}

      <style>{`
        @keyframes pageReveal {
          0% {
            opacity: 0;
            transform: translateY(14px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes navProgress {
          0% {
            transform: scaleX(0);
            transform-origin: left;
            opacity: 1;
          }
          70% {
            transform: scaleX(1);
            transform-origin: left;
            opacity: 1;
          }
          100% {
            transform: scaleX(1);
            transform-origin: right;
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}

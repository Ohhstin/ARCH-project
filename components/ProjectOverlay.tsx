"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { Project } from "@/lib/cms-data";

export interface ProjectOverlayProps {
  project: Project;
  onClose: () => void;
}

// ---------------------------------------------------------------------------
// Architectural narrative texts matching the requested layout design
// ---------------------------------------------------------------------------
const DEFAULT_NARRATIVE_1 = [
  "This project is a response to the desire for privacy and silence. Here, the architecture does not argue with its surroundings, allowing the individual to become part of nature.",
  "The house is located in the rocky and hilly part of the landscape, where natural elements not only form the general concept of the building, but also become the foundation for its reliable construction.",
  "The facade of the house is made of European larch, which over time is covered with a noble patina. This is the choice in favour of durability, naturalness and connection with the surrounding environment. Overhanging forms on cantilevers create sheltered terraces, while large windows blur the boundaries between interior and landscape.",
];

const DEFAULT_NARRATIVE_2 = [
  "This project is a response to the desire for privacy and silence. Here, the architecture does not argue with its surroundings, allowing the individual to become part of nature.",
  "The house is located in the rocky and hilly part of Scotland, where strong winds, frequent rain and dense fogs not only form the general concept of the building, but also become the foundation for its reliable construction.",
  "The facade of the house is made of European larch, which over time is covered with a noble patina. This is the choice in favour of durability, naturalness and connection with the surrounding environment. Overhanging forms on cantilevers create sheltered terraces, while large windows blur the boundaries between interior and landscape.",
];

const DEFAULT_NARRATIVE_3 = [
  "This project is a response to the desire for privacy and silence. Here, the architecture does not argue with its surroundings, allowing the individual to become part of nature.",
  "The house is located in the rocky and hilly part of Scotland, where strong winds, frequent rain and dense fogs not only form the general concept of the building, but also become the foundation for its reliable construction.",
  "The facade of the house is made of European larch, which over time is covered with a noble patina. This is the choice in favour of durability, naturalness and connection with the surrounding environment. Overhanging forms on cantilevers create sheltered terraces, while large windows blur the boundaries between interior and landscape.",
];

// ---------------------------------------------------------------------------
// Focus Trap Hook
// ---------------------------------------------------------------------------
function useFocusTrap(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const FOCUSABLE =
      'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';
    const nodes = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = nodes[0];
    const last = nodes[nodes.length - 1];

    first?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Tab") return;
      if (nodes.length === 0) {
        e.preventDefault();
        return;
      }

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [ref]);
}

// ---------------------------------------------------------------------------
// Image Card Component (Centered for Mobile & PC)
// ---------------------------------------------------------------------------
interface ProjectImageItemProps {
  src?: string;
  alt: string;
  index: number;
}

function ProjectImageItem({ src, alt, index }: ProjectImageItemProps) {
  return (
    <div className="w-full max-w-[760px] mx-auto aspect-[16/10] bg-[#d9d9d9] relative overflow-hidden rounded-xs border border-gray-200/60 shadow-xs">
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          className="object-cover transition-transform duration-700 hover:scale-[1.02]"
          sizes="(max-width: 768px) 100vw, 760px"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-gray-400 select-none">
          <div className="w-10 h-10 border border-gray-300 flex items-center justify-center mb-2">
            <span className="font-mono text-xs text-gray-400">0{index}</span>
          </div>
          <span className="font-mono text-xs uppercase tracking-widest text-gray-500">
            {alt}
          </span>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main Project Overlay with Full-Screen Hero & Scroll Parallax
// ---------------------------------------------------------------------------
export default function ProjectOverlay({ project, onClose }: ProjectOverlayProps) {
  const [mounted, setMounted] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [scrollY, setScrollY] = useState(0);

  const overlayRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Focus trap
  useFocusTrap(overlayRef);

  // Lock body scroll when overlay is open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Mount entrance animation
  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // Parallax scroll listener
  const handleScroll = useCallback(() => {
    if (scrollContainerRef.current) {
      setScrollY(scrollContainerRef.current.scrollTop);
    }
  }, []);

  // Close animation handler
  const handleClose = useCallback(() => {
    if (isClosing) return;
    setIsClosing(true);
    setTimeout(onClose, 320);
  }, [isClosing, onClose]);

  // Escape key handler
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") handleClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [handleClose]);

  // Prepare description paragraphs
  const primaryNarrative = project.description
    ? [project.description, DEFAULT_NARRATIVE_1[1], DEFAULT_NARRATIVE_1[2]]
    : DEFAULT_NARRATIVE_1;

  // Additional gallery image URLs (if project provides extra images, or fallback to hero/placeholders)
  const images = [
    project.imageUrl || "",
    project.imageUrl || "",
    project.imageUrl || "",
    project.imageUrl || "",
  ];

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Project: ${project.title}`}
      className="fixed inset-0 z-50 overflow-hidden bg-black transition-opacity duration-300 ease-out"
      style={{
        opacity: mounted && !isClosing ? 1 : 0,
      }}
    >
      {/* ── Fixed Floating Close Button ── */}
      <button
        id="project-overlay-close-btn"
        onClick={handleClose}
        aria-label="Close project view"
        className="fixed top-5 right-5 md:top-8 md:right-8 z-50 w-11 h-11 rounded-full bg-white/90 backdrop-blur-md shadow-lg flex items-center justify-center text-black hover:bg-white hover:scale-105 active:scale-95 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-black cursor-pointer"
      >
        <span className="font-mono text-base font-bold leading-none select-none">✕</span>
      </button>

      {/* ── Scrollable Viewport Container ── */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="relative w-full h-full overflow-y-auto overscroll-contain scroll-smooth"
        style={{
          WebkitOverflowScrolling: "touch",
        }}
      >
        {/* ── 1. Full Screen Hero Image (100vw × 100vh / 100dvh) with Parallax ── */}
        <div className="relative w-full h-screen min-h-[100dvh] overflow-hidden bg-[#222]">
          <div
            className="absolute inset-0 w-full h-full transition-transform duration-75 ease-out"
            style={{
              transform: `translate3d(0, ${scrollY * 0.4}px, 0)`,
              willChange: "transform",
            }}
          >
            {project.imageUrl ? (
              <Image
                src={project.imageUrl}
                alt={project.title}
                fill
                priority
                className="object-cover"
                sizes="100vw"
              />
            ) : (
              <div className="w-full h-full bg-[#d0d0d0] flex flex-col items-center justify-center p-8 text-neutral-600">
                <span className="font-mono text-sm uppercase tracking-widest text-neutral-500 mb-2">
                  {project.title}
                </span>
                <span className="font-mono text-xs text-neutral-400">
                  Full Screen Preview
                </span>
              </div>
            )}

            {/* Subtle bottom gradient to enhance parallax depth */}
            <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/50 to-transparent pointer-events-none" />
          </div>

          {/* Scroll Down Invitation Indicator */}
          <div
            className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-white/80 pointer-events-none transition-opacity duration-300"
            style={{
              opacity: Math.max(0, 1 - scrollY / 200),
            }}
          >
            <span className="font-mono text-[10px] tracking-[0.25em] uppercase text-white/70">
              Scroll to explore
            </span>
            <svg
              className="w-4 h-4 animate-bounce text-white/90"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </div>
        </div>

        {/* ── 2. White Project Content Sheet (Rises smoothly over hero) ── */}
        <div className="relative z-10 bg-white min-h-screen text-black shadow-2xl">
          <div className="w-full max-w-[760px] mx-auto px-5 sm:px-8 pt-16 md:pt-24 pb-28">

            {/* ── Title & Meta Header ── */}
            <header className="mb-8">
              <h1 className="font-bold text-2xl sm:text-3xl md:text-4xl text-black leading-tight tracking-tight mb-4">
                {project.title || "Title of project"}
              </h1>

              <div className="flex flex-wrap items-center gap-x-8 gap-y-2 font-mono text-xs sm:text-sm text-black">
                <div>
                  <span className="font-bold">Year:</span>{" "}
                  <span className="text-gray-700">2025</span>
                </div>
                <div>
                  <span className="font-bold">Location:</span>{" "}
                  <span className="text-gray-700">{project.location || "Thiruvananthapuram"}</span>
                </div>
              </div>
            </header>

            {/* ── Text Block 1 (Top Description) ── */}
            <section className="space-y-4 text-xs sm:text-sm md:text-base leading-relaxed text-gray-800 mb-12 md:mb-16">
              {primaryNarrative.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </section>

            {/* ── Images 1 & 2 (Stacked in Middle) ── */}
            <div className="space-y-8 md:space-y-12 mb-12 md:mb-16">
              <ProjectImageItem
                src={images[0]}
                alt={`${project.title} - View 1`}
                index={1}
              />
              <ProjectImageItem
                src={images[1]}
                alt={`${project.title} - View 2`}
                index={2}
              />
            </div>

            {/* ── Text Block 2 (Appears after every 2 images) ── */}
            <section className="space-y-4 text-xs sm:text-sm md:text-base leading-relaxed text-gray-800 mb-12 md:mb-16">
              {DEFAULT_NARRATIVE_2.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </section>

            {/* ── Images 3 & 4 (Stacked in Middle) ── */}
            <div className="space-y-8 md:space-y-12 mb-12 md:mb-16">
              <ProjectImageItem
                src={images[2]}
                alt={`${project.title} - View 3`}
                index={3}
              />
              <ProjectImageItem
                src={images[3]}
                alt={`${project.title} - View 4`}
                index={4}
              />
            </div>

            {/* ── Text Block 3 (Appears after every 2 images) ── */}
            <section className="space-y-4 text-xs sm:text-sm md:text-base leading-relaxed text-gray-800 mb-16 md:mb-20">
              {DEFAULT_NARRATIVE_3.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </section>

            {/* ── Footer Navigation / Close ── */}
            <div className="pt-12 border-t border-gray-100 flex justify-center">
              <button
                type="button"
                onClick={handleClose}
                className="font-mono text-xs tracking-widest uppercase px-6 py-3 border border-black hover:bg-black hover:text-white transition-colors duration-200 cursor-pointer"
              >
                Close Project
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}

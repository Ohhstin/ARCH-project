"use client";

import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import type { Studio } from "@/lib/studio";

gsap.registerPlugin(CustomEase);
CustomEase.create("alpha", ".25,.46,.45,.9");
CustomEase.create("fastInOut", "M0,0 C0.094,0.026 0.124,0.127 0.157,0.29 0.197,0.486 0.254,0.8 0.348,0.884 0.42,0.949 0.374,1 1,1");

export { gsap };

/** Each studio's name as its wordmark shows it; studio Muttam's is in Malayalam. */
export const studioWords: Record<Studio, { text: string; lang: string; className: string }> = {
  end: { text: "END Design Lab", lang: "en", className: "" },
  muttom: { text: "മുറ്റം", lang: "ml", className: "malayalam" },
};

/** Set by the splash when a studio name has grown into the loader's wordmark. */
export const handoff: { studio: Studio | null } = { studio: null };

/** The loader's side margin at a viewport width: 2 fluid rem (1.6 on phones). */
export function loaderMargin(width: number) {
  const designWidth = width >= 1280 ? 1440 : width >= 1024 ? 1024 : width >= 768 ? 768 : 375;
  const unit = (10 * width) / designWidth;
  return { unit, margin: (width < 768 ? 1.6 : 2) * unit };
}

/**
 * The wordmark's scale from a measured box: as wide as the margins allow, but no taller
 * than 18% of the screen (a short word such as മുറ്റം would otherwise fill it).
 * Splash and loader both use it, so the hand-off lands on the same spot.
 */
export function wordmarkScale(width: number, height: number, viewportWidth: number, viewportHeight: number) {
  return Math.min((viewportWidth - 2 * loaderMargin(viewportWidth).margin) / width, (0.18 * viewportHeight) / height);
}

/** Letters of a RollWord: the top copy passes through, the bottom copy settles. */
export function rollLetters(root: Element | Document) {
  return {
    top: [...root.querySelectorAll('[data-roll="top"] [data-letter]')],
    bottom: [...root.querySelectorAll('[data-roll="bottom"] [data-letter]')],
  };
}

export function hideLetters(letters: ReturnType<typeof rollLetters>) {
  gsap.set(letters.top, { yPercent: 120 });
  gsap.set(letters.bottom, { yPercent: 240 });
}

// The top copy leaves to -150% (not -120%) so descenders such as "g" clear the clip.
export function rollIn(timeline: gsap.core.Timeline, letters: ReturnType<typeof rollLetters>, position: gsap.Position) {
  return timeline
    .to(letters.top, { yPercent: -150, ease: "expo.out", duration: 2, stagger: 0.0475 }, position)
    .to(letters.bottom, { yPercent: 0, ease: "expo.out", duration: 2, stagger: 0.0475 }, "<");
}

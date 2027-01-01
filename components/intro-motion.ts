"use client";

import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import type { Studio } from "@/lib/studio";

gsap.registerPlugin(CustomEase);
CustomEase.create("alpha", ".25,.46,.45,.9");
CustomEase.create("fastInOut", "M0,0 C0.094,0.026 0.124,0.127 0.157,0.29 0.197,0.486 0.254,0.8 0.348,0.884 0.42,0.949 0.374,1 1,1");

export { gsap };

/** Set by the splash when a studio name has moved into the loader's wordmark. */
export const handoff: { studio: Studio | null } = { studio: null };

/** The loader's side margin at a viewport width: 2 fluid rem (1.6 on phones). */
export function loaderMargin(width: number) {
  const designWidth = width >= 1280 ? 1440 : width >= 1024 ? 1024 : width >= 768 ? 768 : 375;
  const unit = (10 * width) / designWidth;
  return { unit, margin: (width < 768 ? 1.6 : 2) * unit };
}

/** Tablets and desktops keep the splash's name size in the loader; phones, sideways too, fill the width. */
export function keepsSplashSize(width: number, height: number) {
  return width >= 1024 || Math.min(width, height) >= 600;
}

/**
 * On phones, the wordmark's scale from a measured box: as wide as the margins allow, but no taller
 * than 18% of the screen (a short word would otherwise fill it).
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

/** How far letters leave upwards: enough for descenders such as "g" and റ്റ to clear the clip. */
export const ROLL_OUT = -172;
/** Where letters wait below the clip: the top copy just under it, the bottom copy one step further. */
export const ROLL_IN = 170;

export function hideLetters(letters: ReturnType<typeof rollLetters>) {
  gsap.set(letters.top, { yPercent: ROLL_IN });
  gsap.set(letters.bottom, { yPercent: 2 * ROLL_IN });
}

export function rollIn(timeline: gsap.core.Timeline, letters: ReturnType<typeof rollLetters>, position: gsap.Position) {
  return timeline
    .to(letters.top, { yPercent: ROLL_OUT, ease: "expo.out", duration: 2, stagger: 0.0475 }, position)
    .to(letters.bottom, { yPercent: 0, ease: "expo.out", duration: 2, stagger: 0.0475 }, "<");
}

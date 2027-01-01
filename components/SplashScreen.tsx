"use client";

import { Fragment, useLayoutEffect, useRef, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { studioNames, studioPath, studioWords, type Studio } from "@/lib/studio";
import { ROLL_OUT, gsap, handoff, hideLetters, keepsSplashSize, rollIn, rollLetters, wordmarkScale } from "./intro-motion";
import RollWord from "./RollWord";
import styles from "./SplashScreen.module.css";

const studios: Studio[] = ["end", "muttom"];
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function SplashScreen() {
  const router = useRouter();
  const root = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const divider = useRef<HTMLSpanElement>(null);
  const intro = useRef<gsap.core.Timeline>(null);
  const leaving = useRef(false);

  // Opening: the same white fade and letter roll as the studio loader.
  useLayoutEffect(() => {
    studios.forEach(studio => router.prefetch(studioPath(studio)));
    if (reducedMotion()) {
      panel.current!.style.display = "none";
      return;
    }
    const ctx = gsap.context(() => {
      const letters = rollLetters(root.current!);
      hideLetters(letters);
      gsap.set(divider.current, { scaleY: 0 });
      const timeline = gsap.timeline({ delay: 0.25, paused: true });
      timeline.to(panel.current, { autoAlpha: 0, ease: "alpha", duration: 0.35 });
      rollIn(timeline, letters, "<30%");
      timeline.to(divider.current, { scaleY: 1, ease: "fastInOut", duration: 1.2 }, "<");
      intro.current = timeline;
      document.fonts.ready.then(() => timeline.play());
    }, root);
    return () => ctx.revert();
  }, [router]);

  // The chosen name moves to the centre, growing to full width on phones; the loader's wordmark then takes over.
  function choose(event: MouseEvent<HTMLAnchorElement>, studio: Studio) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reducedMotion()) return;
    event.preventDefault();
    if (leaving.current) return;
    leaving.current = true;
    intro.current?.progress(1);

    const link = event.currentTarget;
    const chosen = link.querySelector<HTMLElement>("[data-roll-word]")!;
    const other = [...root.current!.querySelectorAll("a")].find(a => a !== link)!;
    const w = window.innerWidth, h = window.innerHeight;
    const rect = chosen.getBoundingClientRect();
    const scale = keepsSplashSize(w, h) ? 1 : wordmarkScale(rect.width, rect.height, w, h);
    // Keep the growing name as live text (no cached layers) so it redraws sharply as it scales.
    gsap.set(chosen.querySelectorAll("[data-letter]"), { willChange: "auto" });

    // An ease without a long tail, so the hand-off happens the moment the name arrives.
    gsap.timeline({
      onComplete: () => {
        handoff.studio = studio;
        router.push(studioPath(studio));
      },
    })
      .to(rollLetters(other).bottom, { yPercent: ROLL_OUT, ease: "fastInOut", duration: 0.8, stagger: 0.015 }, 0)
      .to(divider.current, { scaleY: 0, ease: "fastInOut", duration: 0.6 }, 0)
      .to(root.current, { backgroundColor: "#000", ease: "alpha", duration: 0.6 }, 0)
      .to(chosen, {
        x: w / 2 - (rect.left + rect.width / 2),
        y: h / 2 - (rect.top + rect.height / 2),
        scale, force3D: false, ease: "power3.inOut", duration: 1,
      }, 0.1);
  }

  return <main ref={root} className={styles.splash} aria-label="Choose a studio">
    <noscript><style>{`.${styles.panel}{display:none}`}</style></noscript>
    {studios.map((studio, index) => <Fragment key={studio}>
      {index > 0 && <span ref={divider} className={styles.divider} aria-hidden="true" />}
      <a href={studioPath(studio)} aria-label={studioNames[studio]} onClick={event => choose(event, studio)}>
        <RollWord {...studioWords[studio]} />
      </a>
    </Fragment>)}
    <div ref={panel} className={styles.panel} />
  </main>;
}

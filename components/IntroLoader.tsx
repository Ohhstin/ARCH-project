"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { studioWords, type Studio } from "@/lib/studio";
import { ROLL_IN, ROLL_OUT, gsap, handoff, hideLetters, keepsSplashSize, loaderMargin, rollIn, rollLetters, wordmarkScale } from "./intro-motion";
import RollWord from "./RollWord";
import styles from "./IntroLoader.module.css";

const details: Record<Studio, { title: string[]; location: string[] }> = {
  end: { title: ["Design studio", "Architecture & interior"], location: ["Thiruvananthapuram", "India"] },
  muttom: { title: ["Design studio", "Landscape"], location: ["Thiruvananthapuram", "India"] },
};

// Plays once per full page load, or when the splash hands a studio name over;
// other client-side visits to the archive skip it.
let played = false;

function Lines({ lines }: { lines: string[] }) {
  return lines.map(line => <div key={line} className={styles.mask}><span className={styles.line}>{line}</span></div>);
}

export default function IntroLoader({ studio }: { studio: Studio }) {
  // Read once on creation: the effect below may run twice in development.
  const [handedOver] = useState(() => handoff.studio === studio);
  const [active, setActive] = useState(() => !played || handedOver);
  const panel = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const { title, location } = details[studio];

  useLayoutEffect(() => {
    if (!active || !root.current || !panel.current) return;
    played = true;
    // Arriving from the splash, the name is already in place on black.
    handoff.studio = null;
    const app = document.querySelector<HTMLElement>(".studio-shell");
    const html = document.documentElement;
    if (!app || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      panel.current.style.display = root.current.style.display = "none";
      return;
    }
    const el = root.current;
    const q = gsap.utils.selector(el);
    const logo = q(`.${styles.logo}`)[0] as HTMLElement;
    const word = q("[data-roll-word]")[0] as HTMLElement;
    const counterEl = counter.current!;
    const w = window.innerWidth, h = window.innerHeight, isMobile = w < 1200;
    const remPx = (n: number) => n * loaderMargin(w).unit;
    let waitTimer = 0;
    let landing = 0; // The wordmark's y once it has risen to the top.
    let removeWaitListeners = () => {};

    // Size the wordmark by the rule the splash also uses, so a hand-off lands exactly.
    function fit() {
      if (keepsSplashSize(w, h)) {
        logo.style.fontSize = "var(--splash-name-size)";
        return;
      }
      logo.style.fontSize = "100px";
      logo.style.fontSize = 100 * wordmarkScale(word.offsetWidth, word.offsetHeight, w, h) + "px";
    }
    fit();
    html.classList.add("intro-loading");
    app.style.position = "relative";

    const ctx = gsap.context(self => {
      const letters = rollLetters(el);
      const titleLines = q(`.${styles.title} .${styles.line}`);
      const locationLines = q(`.${styles.location} .${styles.line}`);
      const status = q(`.${styles.status} .${styles.line}`);
      const overlay = q(`.${styles.overlay}`);

      // The page sits shrunk and fully clipped, just below where the wordmark will land.
      // Placed after the final fit, since the wordmark's height decides where that is.
      function placeApp() {
        gsap.set(app, {
          scale: 1 - remPx(4) / w, y: 0,
          clipPath: isMobile ? `inset(${1.1 * h}px ${0.1 * w}px 0px)` : `inset(${h}px ${0.3 * w}px 0px)`,
        });
        gsap.set(app, { y: logo.offsetHeight - app!.getBoundingClientRect().top });
      }
      placeApp();
      gsap.set([titleLines, locationLines, status], { yPercent: 100 });

      const progress = { value: 0 };
      const exit = gsap.timeline({ paused: true });
      const intro = gsap.timeline({ delay: handedOver ? 0 : 0.25, paused: true });

      if (handedOver) {
        // The name arrives already in place: roll every letter over once, like on a fresh load.
        gsap.set(panel.current, { autoAlpha: 0 });
        gsap.set(letters.top, { yPercent: ROLL_IN });
        gsap.set(letters.bottom, { yPercent: 0 });
        intro.to(letters.bottom, { yPercent: ROLL_OUT, ease: "expo.out", duration: 1.6, stagger: 0.0475 }, 0)
          .to(letters.top, { yPercent: 0, ease: "expo.out", duration: 1.6, stagger: 0.0475 }, "<")
          .to(titleLines, { yPercent: 0, ease: "expo.out", duration: 1.2, stagger: 0.075 }, 0.1);
      } else {
        hideLetters(letters);
        intro.to(panel.current, { autoAlpha: 0, ease: "alpha", duration: 0.35 });
        rollIn(intro, letters, "<30%");
        intro.to(titleLines, { yPercent: 0, ease: "expo.out", duration: 1.2, stagger: 0.075 }, "<");
      }
      intro.to(locationLines, { yPercent: 0, ease: "expo.out", duration: 1.2, stagger: 0.075 }, "<+0.1")
        .to(status, { yPercent: 0, ease: "expo.out", duration: 1.2, stagger: 0.075 }, "<+0.1")
        .to(progress, {
          value: 100, ease: "fastInOut", duration: handedOver ? 1.4 : 2,
          onUpdate: () => { counterEl.textContent = Math.round(progress.value) + "%"; },
        }, "<")
        .call(() => { exit.play(); }, [], isMobile ? "<20%" : "<50%");

      exit.to(titleLines, { yPercent: -100, ease: "fastInOut", duration: 1.2, stagger: 0.05 }, 0)
        .to(locationLines, { yPercent: -100, ease: "fastInOut", duration: 1.2, stagger: 0.05 }, "<+0.1")
        .to(status, { yPercent: -100, ease: "fastInOut", duration: 1.2, stagger: 0.05 }, "<+0.1")
        // Measured when the move starts, after the final fit.
        .to(logo, { y: () => (landing = -logo.getBoundingClientRect().top), ease: "fastInOut", duration: 1.7 }, isMobile ? "<25%" : 0.1)
        .to(app, { clipPath: "inset(0px 0px 0px)", ease: "fastInOut", duration: 1.7 }, "<")
        // The ease covers ~94% of its distance in 40% of its time: move on from there.
        .call(() => waitForScroll(), [], "<40%");

      // The page slides over the wordmark on the first scroll, or after a short pause.
      // Recorded in this context, so unmounting mid-slide reverts it too.
      const settle = () => self.add(() => {
        removeWaitListeners();
        gsap.timeline({ onComplete: finish })
          // Absolute target, taking over from the rise if it is still easing in.
          .to(logo, { y: landing - (isMobile ? 0.06 : 0.12) * h, overwrite: "auto", ease: "fastInOut", duration: 1.2 }, 0)
          .to(overlay, { opacity: 0.9, ease: "alpha", duration: 0.6 }, "<")
          .to(app, { scale: 1, y: 0, overwrite: "auto", ease: "fastInOut", duration: 1.2 }, "<");
      });
      function waitForScroll() {
        const events = ["wheel", "touchmove", "keydown"] as const;
        events.forEach(type => window.addEventListener(type, settle, { passive: true }));
        waitTimer = window.setTimeout(settle, 150);
        removeWaitListeners = () => {
          window.clearTimeout(waitTimer);
          events.forEach(type => window.removeEventListener(type, settle));
        };
      }

      // Wait for Roboto so the wordmark is measured in its real face.
      if (handedOver) intro.play();
      else document.fonts.ready.then(() => { fit(); placeApp(); intro.play(); });
    }, el);

    function finish() {
      removeWaitListeners();
      gsap.set(app!, { clearProps: "all" });
      html.classList.remove("intro-loading");
      setActive(false);
    }
    // A width change mid-intro would leave the wordmark and page misaligned: skip to the page.
    function resize() {
      if (window.innerWidth === w) return;
      ctx.revert();
      finish();
    }
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      removeWaitListeners();
      ctx.revert();
      html.classList.remove("intro-loading");
      app.style.position = "";
    };
  }, [active, handedOver]);

  if (!active) return null;
  return <>
    <noscript><style>{`.${styles.panel},.${styles.loader}{display:none}`}</style></noscript>
    <div ref={panel} className={styles.panel} />
    <div ref={root} className={styles.loader} aria-hidden="true">
      <div className={styles.logo}><RollWord {...studioWords[studio]} /></div>
      <div className={styles.overlay} />
      <div className={styles.meta}>
        <div className={styles.grid}><div className={styles.title}><Lines lines={title} /></div></div>
        <div className={`${styles.grid} ${styles.lower}`}>
          <div className={styles.location}><Lines lines={location} /></div>
          <div className={styles.status}>
            <div className={styles.statusInner}>
              <div className={styles.mask}><span className={styles.line}>Loading</span></div>
              <div className={styles.mask}><span ref={counter} className={styles.line}>0%</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </>;
}

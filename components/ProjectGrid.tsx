"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Project } from "@/lib/projects";
import ProjectCard from "./ProjectCard";
import styles from "./ProjectArchive.module.css";

// Spring stiffness of the rail: higher values settle on a card sooner.
const GLIDE_RATE = 5.5;
// How quickly the cards shrink and grow with the scroll speed, in milliseconds.
const SCALE_EASE = 130;
// Repeated cards on each side of the rail, so narrow cards still fill the page
// on both sides when the rail wraps around.
const LOOP_COPIES = 3;

const getSlug = (project: Project) => project.sourceSlug || project.id;

export default function ProjectGrid({ projects }: { projects: Project[] }) {
  const search = useSearchParams();
  const list = useRef<HTMLUListElement>(null);
  const query = search.toString();
  // A link such as /end?project=canal-market opens that project on arrival.
  const [selection, setSelection] = useState(() => {
    const slug = search.get("project");
    return slug ? { slug, query } : null;
  });
  const discipline = search.get("discipline")?.toLowerCase();
  const type = search.get("type")?.toLowerCase();
  const words = (search.get("q") || "").toLowerCase().trim().split(/\s+/).filter(Boolean);
  const visible = projects.filter(project => {
    const disciplines = project.disciplines?.length ? project.disciplines : ["architecture"];
    const types = [project.projectType, project.typology].map(value => value?.toLowerCase());
    return (!discipline || disciplines.some(value => value.toLowerCase() === discipline))
      && (!type || types.includes(type))
      && (!words.length || words.every(word =>
        [project.title, project.location, project.year, project.description, project.status, project.client, ...types, ...disciplines]
          .some(value => value?.toLowerCase().includes(word))));
  });

  if (discipline) {
    visible.sort((a, b) => (a.disciplineOrder?.[discipline] ?? Infinity) - (b.disciplineOrder?.[discipline] ?? Infinity));
  }

  const selected = selection?.query === query ? selection.slug : null;
  const activeSlug = visible.some(project => getSlug(project) === selected) ? selected : null;

  const loops = visible.length > 1;
  const copies = loops ? LOOP_COPIES : 0;
  const cards = Array.from({ length: visible.length + copies * 2 }, (_, i) =>
    visible[(i - copies + visible.length * copies) % visible.length]);

  useLayoutEffect(() => {
    const rail = list.current;
    const first = (rail?.querySelector(":scope > [data-open='true']") ?? rail?.children[LOOP_COPIES]) as HTMLElement | undefined;
    if (rail && loops && first) {
      rail.scrollTo({ left: first.offsetLeft + (first.offsetWidth - rail.clientWidth) / 2, behavior: "instant" });
    }
  }, [loops, query]);

  useEffect(() => {
    const container = list.current;
    if (!container || activeSlug || !loops) return;
    const rail = container;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Cards share one height but not one width, so each has its own center.
    let centers: number[] = [];
    let period = 0;
    let stride = 0;
    let pageWidth = 0;
    function measure() {
      pageWidth = rail.clientWidth;
      const all = Array.from(rail.children as HTMLCollectionOf<HTMLElement>,
        card => card.offsetLeft + (card.offsetWidth - pageWidth) / 2);
      centers = all.slice(LOOP_COPIES, -LOOP_COPIES);
      period = all[all.length - LOOP_COPIES] - centers[0];
      stride = period / centers.length;
    }
    measure();
    const observer = new ResizeObserver(() => {
      // Hold the current card in the center when the layout changes size.
      const card = Math.round(cardAt(target));
      const before = [...centers, period].join();
      measure();
      if (!stride || [...centers, period].join() === before) return;
      position = target = centerOf(card);
      velocity = 0;
      rail.scrollLeft = wrap(position);
    });
    observer.observe(rail);
    for (const card of rail.children) observer.observe(card);

    function wrap(position: number) {
      // Wrap halfway between cards so the selected card is always a real one.
      const lower = (centerOf(-1) + centerOf(0)) / 2;
      if (!period || (position >= lower && position < lower + period)) return position;
      return lower + ((position - lower) % period + period) % period;
    }

    let frame = 0;
    let position = rail.scrollLeft;
    let target = position;
    let lastFrame = 0;
    let velocity = 0;
    let rate = GLIDE_RATE;
    let pressed = false;
    let idle: ReturnType<typeof setTimeout>;

    // Card numbers keep counting past either end of the list, one lap per period.
    function centerOf(card: number) {
      const lap = Math.floor(card / centers.length);
      return centers[card - lap * centers.length] + lap * period;
    }

    // The fractional card number at a scroll offset.
    function cardAt(offset: number) {
      const lap = Math.floor((offset - centers[0]) / period);
      const within = offset - lap * period;
      let card = 0;
      while (card < centers.length - 1 && centers[card + 1] <= within) card++;
      const from = centers[card];
      const to = centers[card + 1] ?? centers[0] + period;
      return lap * centers.length + card + (within - from) / (to - from);
    }

    function glide(now: number) {
      const elapsed = Math.max(0, Math.min(48, now - lastFrame)) / 1000;
      lastFrame = now;
      // A critically damped spring keeps its velocity when the destination
      // moves on to another card, so a gesture stays one continuous motion.
      const offset = position - target;
      const impulse = velocity + rate * offset;
      const decay = Math.exp(-rate * elapsed);
      position = target + (offset + impulse * elapsed) * decay;
      velocity = (velocity - rate * impulse * elapsed) * decay;
      const done = reducedMotion.matches || (Math.abs(target - position) < 0.35 && Math.abs(velocity) < 4);
      if (done) {
        position = target;
        velocity = 0;
      }
      rail.scrollLeft = wrap(position);
      frame = done ? 0 : requestAnimationFrame(glide);
    }

    function glideTo(destination: number) {
      target = destination;
      const distance = target - position;
      if (Math.abs(distance) < 0.5 && !frame) return;
      // Brake harder when arriving fast, so the rail never runs past the center.
      rate = distance * velocity > 0 ? Math.max(GLIDE_RATE, velocity / distance) : GLIDE_RATE;
      if (frame) return;
      lastFrame = performance.now();
      frame = requestAnimationFrame(glide);
    }

    // Adopt scrolling the glide didn't cause, such as focus or the keyboard.
    function sync() {
      if (frame || Math.abs(rail.scrollLeft - wrap(position)) <= 1) return;
      position = target = rail.scrollLeft;
      lastWheel = -Infinity;
    }

    function scheduleCenter() {
      clearTimeout(idle);
      idle = setTimeout(() => {
        if (pressed || !stride) return;
        sync();
        glideTo(centerOf(Math.round(cardAt(target))));
      }, 110);
    }

    let lastWheel = -Infinity;
    let origin = 0;
    let travel = 0;
    let lead = 0;
    let pace = 0;
    let peak = 0;
    let low = Infinity;
    let steps = 0;

    function wheel(event: WheelEvent) {
      if (event.ctrlKey || !stride) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? pageWidth : 1;
      const delta = (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * unit;
      if (!delta) return;
      event.preventDefault();
      sync();
      const now = event.timeStamp;
      const pause = now - lastWheel;
      lastWheel = now;
      // Input picking up again after fading out is a second swipe.
      pace = pace * Math.exp(-pause / 120) + Math.abs(delta);
      if (pause > 180 || delta * travel < 0 || pace > low * 1.5 + 20) {
        origin = Math.round(cardAt(target));
        if (delta * velocity < 0) {
          // Turning back: count from the card the rail is about to reach.
          const direction = Math.sign(velocity);
          origin = direction * Math.min(direction * origin, Math.ceil(direction * cardAt(position)));
        }
        travel = lead = peak = steps = 0;
        pace = Math.abs(delta);
        low = Infinity;
      }
      travel += delta;
      // Recent input predicts where the gesture is heading, so the next card is
      // chosen before the rail slows down for the current one.
      lead = lead * Math.exp(-pause / 300) + delta;
      // Trackpads keep sending momentum long after a swipe. Let it fade without
      // starting another move once the rail has begun to settle.
      peak = Math.max(pace, peak * Math.exp(-pause / 3000));
      if (steps && pace < peak * 0.6) {
        low = Math.min(low, pace);
        return;
      }
      if (!steps && Math.abs(travel) < stride * 0.04) {
        glideTo(centerOf(origin) + travel);
        scheduleCenter();
        return;
      }
      clearTimeout(idle);
      steps = Math.max(1, steps, Math.floor(Math.abs(travel + lead) / stride + 0.75));
      glideTo(centerOf(origin + Math.sign(travel) * steps));
    }

    let dragging = false;
    let dragX = 0;
    let samples: { time: number; x: number }[] = [];

    function press(event: PointerEvent) {
      if (!event.isPrimary) return;
      clearTimeout(idle);
      cancelAnimationFrame(frame);
      frame = 0;
      velocity = 0;
      target = position;
      lastWheel = -Infinity;
      pressed = true;
      dragging = false;
      dragX = event.clientX;
      samples = [];
      sync();
    }

    function drag(event: PointerEvent) {
      if (!pressed || !event.isPrimary || event.pointerType === "mouse") return;
      if (!dragging) {
        if (Math.abs(event.clientX - dragX) < 6) return;
        dragging = true;
        dragX = event.clientX;
      }
      position = target = position + dragX - event.clientX;
      dragX = event.clientX;
      rail.scrollLeft = wrap(position);
      samples = samples.filter(sample => event.timeStamp - sample.time < 80);
      samples.push({ time: event.timeStamp, x: dragX });
    }

    function release(event: PointerEvent) {
      if (!pressed || !event.isPrimary) return;
      pressed = dragging = false;
      if (!stride) return;
      const first = samples[0];
      const last = samples[samples.length - 1];
      const flicked = first && last.time > first.time && event.timeStamp - last.time < 60;
      velocity = flicked ? (first.x - last.x) / (last.time - first.time) * 1000 : 0;
      if (Math.abs(velocity) < 200) velocity = 0;
      const direction = Math.sign(velocity) || 1;
      const from = direction * cardAt(position);
      const speed = Math.abs(velocity) / stride;
      // A flick always lands on a card far enough ahead to slow down smoothly.
      const card = speed ? Math.max(Math.round(from + speed * 0.2), Math.ceil(from + speed / 14)) : Math.round(from);
      glideTo(centerOf(direction * card));
    }

    let previous = rail.scrollLeft;
    let lastTime = performance.now();
    let settle: ReturnType<typeof setTimeout>;
    let cardScale = 1;
    let scaleTarget = 1;
    let scaleFrame = 0;
    let lastScale = 0;
    // Written to each card rather than to a variable on the rail: a variable is
    // inherited, so every change would restyle everything inside every card.
    function setCardScale(scale: number) {
      cardScale = scale;
      for (const item of rail.children) {
        const card = item.querySelector<HTMLElement>("[data-card]");
        if (card) card.style.transform = scale === 1 ? "" : `scale(${scale.toFixed(4)})`;
      }
    }
    function easeScale(now: number) {
      const elapsed = Math.max(0, Math.min(48, now - lastScale));
      lastScale = now;
      const next = scaleTarget + (cardScale - scaleTarget) * Math.exp(-elapsed / SCALE_EASE);
      const done = Math.abs(next - scaleTarget) < 0.0005;
      setCardScale(done ? scaleTarget : next);
      scaleFrame = done ? 0 : requestAnimationFrame(easeScale);
    }
    function scaleTo(scale: number) {
      scaleTarget = scale;
      if (scaleFrame || scale === cardScale) return;
      lastScale = performance.now();
      scaleFrame = requestAnimationFrame(easeScale);
    }
    function animateScroll() {
      const wrapped = wrap(rail.scrollLeft);
      if (Math.abs(wrapped - rail.scrollLeft) > 1) {
        rail.scrollTo({ left: wrapped, behavior: "instant" });
        previous = rail.scrollLeft;
      }
      if (!frame && !pressed) scheduleCenter();
      if (reducedMotion.matches) return;
      const now = performance.now();
      const delta = Math.abs(rail.scrollLeft - previous);
      const distance = period ? Math.min(delta, Math.abs(period - delta)) : delta;
      const speed = distance * 16 / Math.max(1, now - lastTime);
      previous = rail.scrollLeft;
      lastTime = now;
      scaleTo(1 - (0.132 / 0.752) * Math.min(speed / 44, 1));
      clearTimeout(settle);
      settle = setTimeout(() => scaleTo(1), 120);
    }
    rail.addEventListener("pointerdown", press);
    rail.addEventListener("pointermove", drag);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    rail.addEventListener("wheel", wheel, { passive: false });
    rail.addEventListener("scroll", animateScroll, { passive: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(idle);
      rail.removeEventListener("pointerdown", press);
      rail.removeEventListener("pointermove", drag);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      rail.removeEventListener("wheel", wheel);
      rail.removeEventListener("scroll", animateScroll);
      clearTimeout(settle);
      cancelAnimationFrame(scaleFrame);
      if (cardScale === 1) return;
      // Opened mid-scroll: let the cards ease back to full size from where they are.
      const from = `scale(${cardScale})`;
      setCardScale(1);
      for (const card of rail.querySelectorAll("[data-card]")) {
        card.animate([{ transform: from }, { transform: "none" }], { duration: 300, easing: "ease-out" });
      }
    };
  }, [activeSlug, loops, query, cards.length]);

  return (
    <section id="projects" aria-label="Projects" className={styles.archive}>
      <ul className={styles.items} ref={list} data-reading={Boolean(activeSlug)} data-loops={loops}>
        {cards.map((project, index) => {
          const copy = index < copies || index >= cards.length - copies;
          const slug = getSlug(project);
          const open = !copy && slug === activeSlug;
          return (
            <li key={copy ? "loop-copy-" + index : project.id} aria-hidden={copy || undefined} className={styles.item} data-slug={slug}
              data-open={open} inert={copy || (Boolean(activeSlug) && !open)}>
              <ProjectCard project={project} open={open}
                onToggle={() => setSelection(open ? null : { slug, query })} />
            </li>
          );
        })}
      </ul>
      {visible.length === 0 && <p className={styles.empty} role="status">No projects found.</p>}
    </section>
  );
}

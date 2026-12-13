"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Project } from "@/lib/projects";
import ProjectCard from "./ProjectCard";
import styles from "./ProjectArchive.module.css";

const getSlug = (project: Project) => project.sourceSlug || project.id;

export default function ProjectGrid({ projects }: { projects: Project[] }) {
  const search = useSearchParams();
  const list = useRef<HTMLUListElement>(null);
  const [selection, setSelection] = useState<{ slug: string; query: string } | null>(null);
  const query = search.toString();
  const activeSlug = selection?.query === query ? selection.slug : null;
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

  const loops = visible.length > 1;
  const cards = loops ? [visible[visible.length - 1], ...visible, visible[0]] : visible;

  useLayoutEffect(() => {
    const rail = list.current;
    const first = rail?.children[1] as HTMLElement | undefined;
    if (rail && loops && first) {
      rail.scrollTo({ left: first.offsetLeft + (first.offsetWidth - rail.clientWidth) / 2, behavior: "instant" });
    }
  }, [loops, query]);

  useEffect(() => {
    const container = list.current;
    if (!container || activeSlug || !loops) return;
    const rail = container;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let start = 0;
    let period = 0;
    let stride = 0;
    let pageWidth = 0;
    function measure() {
      const first = rail.children[1] as HTMLElement;
      const copy = rail.lastElementChild as HTMLElement;
      pageWidth = rail.clientWidth;
      start = first.offsetLeft + (first.offsetWidth - pageWidth) / 2;
      period = copy.offsetLeft - first.offsetLeft;
      stride = period / (rail.childElementCount - 2);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    observer.observe(rail.children[1]);

    function wrap(position: number) {
      // Wrap halfway between cards so the selected card is always a real one.
      const lower = start - stride / 2;
      if (!period || (position >= lower && position < lower + period)) return position;
      return lower + ((position - lower) % period + period) % period;
    }

    let frame = 0;
    let position = rail.scrollLeft;
    let target = position;
    let lastFrame = 0;
    let velocity = 0;
    let centering = false;
    let dragging = false;
    let idle: ReturnType<typeof setTimeout>;

    function glide(now: number) {
      const elapsed = Math.min(48, now - lastFrame) / 1000;
      lastFrame = now;
      // A critically damped spring keeps its velocity when the destination
      // changes from the user's scroll offset to the nearest card center.
      const rate = centering ? 12 : 22;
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

    function startGlide() {
      if (frame) return;
      lastFrame = performance.now();
      frame = requestAnimationFrame(glide);
    }

    function scheduleCenter() {
      clearTimeout(idle);
      idle = setTimeout(() => {
        if (dragging || !stride) return;
        if (!frame) position = target = rail.scrollLeft;
        target = start + Math.round((target - start) / stride) * stride;
        if (Math.abs(position - target) < 0.5 && !frame) return;
        centering = true;
        startGlide();
      }, 110);
    }

    function interrupt() {
      clearTimeout(idle);
      velocity = 0;
      centering = false;
      cancelAnimationFrame(frame);
      frame = 0;
    }

    function hold() {
      dragging = true;
      interrupt();
    }

    function release() {
      if (!dragging) return;
      dragging = false;
      scheduleCenter();
    }

    function wheel(event: WheelEvent) {
      if (event.ctrlKey || event.shiftKey || !event.deltaY || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) {
        interrupt();
        return;
      }
      if (!stride) return;
      event.preventDefault();
      if (!frame) position = target = rail.scrollLeft;
      if (centering) target = position;
      centering = false;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? pageWidth : 1;
      target += event.deltaY * unit;
      startGlide();
      scheduleCenter();
    }
    let previous = rail.scrollLeft;
    let lastTime = performance.now();
    let settle: ReturnType<typeof setTimeout>;
    function animateScroll() {
      const wrapped = wrap(rail.scrollLeft);
      if (Math.abs(wrapped - rail.scrollLeft) > 1) {
        rail.scrollTo({ left: wrapped, behavior: "instant" });
        previous = rail.scrollLeft;
      }
      if (!frame && !dragging) scheduleCenter();
      if (reducedMotion.matches) return;
      const now = performance.now();
      const delta = Math.abs(rail.scrollLeft - previous);
      const distance = period ? Math.min(delta, Math.abs(period - delta)) : delta;
      const speed = distance * 16 / Math.max(1, now - lastTime);
      previous = rail.scrollLeft;
      lastTime = now;
      const scale = 1 - (0.132 / 0.752) * Math.min(speed / 44, 1);
      rail.style.setProperty("--card-scale", String(scale));
      clearTimeout(settle);
      settle = setTimeout(() => {
        rail.style.removeProperty("--card-scale");
      }, 400);
    }
    rail.addEventListener("pointerdown", hold);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    rail.addEventListener("wheel", wheel, { passive: false });
    rail.addEventListener("scroll", animateScroll, { passive: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(idle);
      rail.removeEventListener("pointerdown", hold);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      rail.removeEventListener("wheel", wheel);
      rail.removeEventListener("scroll", animateScroll);
      clearTimeout(settle);
      rail.style.removeProperty("--card-scale");
    };
  }, [activeSlug, loops, query, cards.length]);

  return (
    <section id="projects" aria-label="Projects" className={styles.archive}>
      <ul className={styles.items} ref={list} data-reading={Boolean(activeSlug)}>
        {cards.map((project, index) => {
          const copy = loops && (index === 0 || index === cards.length - 1);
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

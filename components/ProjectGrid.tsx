"use client";

import { useEffect, useRef, useState } from "react";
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

  useEffect(() => {
    const container = list.current;
    if (!container || activeSlug) return;
    const rail = container;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let wheelIdle: ReturnType<typeof setTimeout>;

    function centerNearestCard() {
      const center = rail.scrollLeft + rail.clientWidth / 2;
      let distance = Infinity;
      let target = rail.scrollLeft;
      for (const card of rail.querySelectorAll("li")) {
        const offset = card.offsetLeft + card.offsetWidth / 2 - center;
        if (Math.abs(offset) < Math.abs(distance)) {
          distance = offset;
          target = rail.scrollLeft + offset;
        }
      }
      rail.scrollTo({ left: target, behavior: reducedMotion.matches ? "instant" : "smooth" });
      rail.style.removeProperty("scroll-snap-type");
    }

    function wheel(event: WheelEvent) {
      if (event.ctrlKey || event.shiftKey || !event.deltaY || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      if (rail.scrollWidth <= rail.clientWidth) return;
      event.preventDefault();
      const step = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rail.clientWidth : 1;
      rail.style.scrollSnapType = "none";
      rail.scrollLeft += event.deltaY * step;
      clearTimeout(wheelIdle);
      wheelIdle = setTimeout(centerNearestCard, 150);
    }
    let previous = rail.scrollLeft;
    let lastTime = performance.now();
    let settle: ReturnType<typeof setTimeout>;
    function animateScroll() {
      const now = performance.now();
      const speed = Math.abs(rail.scrollLeft - previous) * 16 / Math.max(1, now - lastTime);
      previous = rail.scrollLeft;
      lastTime = now;
      const scale = 1 - (0.132 / 0.752) * Math.min(speed / 44, 1);
      rail.style.setProperty("--card-scale", String(scale));
      clearTimeout(settle);
      settle = setTimeout(() => {
        rail.style.removeProperty("--card-scale");
      }, 400);
    }
    rail.addEventListener("wheel", wheel, { passive: false });
    rail.addEventListener("scroll", animateScroll, { passive: true });
    return () => {
      rail.removeEventListener("wheel", wheel);
      rail.removeEventListener("scroll", animateScroll);
      clearTimeout(settle);
      clearTimeout(wheelIdle);
      rail.style.removeProperty("--card-scale");
      rail.style.removeProperty("scroll-snap-type");
    };
  }, [activeSlug]);

  return (
    <section id="projects" aria-label="Projects" className={styles.archive}>
      <ul className={styles.items} ref={list} data-reading={Boolean(activeSlug)}>
        {visible.map(project => {
          const slug = getSlug(project);
          const open = slug === activeSlug;
          return (
            <li key={project.id} className={styles.item} data-slug={slug}
              data-open={open} inert={Boolean(activeSlug) && !open}>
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

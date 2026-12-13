"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { MouseEvent } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { Project } from "@/lib/projects";
import ProjectCard from "./ProjectCard";
import ProjectOverlay from "./ProjectOverlay";
import styles from "./ProjectArchive.module.css";

const getSlug = (project: Project) => project.sourceSlug || project.id;

export default function ProjectGrid({ projects }: { projects: Project[] }) {
  const search = useSearchParams();
  const pathname = usePathname();
  const activeSlug = pathname.startsWith("/projects/") ? decodeURIComponent(pathname.slice(10)) : null;
  const list = useRef<HTMLUListElement>(null);
  const lastOpened = useRef<string | null>(null);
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
    function wheel(event: WheelEvent) {
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      const step = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rail.clientWidth : 1;
      const before = rail.scrollLeft;
      rail.scrollLeft += event.deltaY * step;
      if (rail.scrollLeft !== before) event.preventDefault();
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
      rail.style.setProperty("--card-time", "600ms");
      clearTimeout(settle);
      settle = setTimeout(() => {
        rail.style.setProperty("--card-time", "1200ms");
        rail.style.removeProperty("--card-scale");
      }, 400);
    }
    rail.addEventListener("wheel", wheel, { passive: false });
    rail.addEventListener("scroll", animateScroll, { passive: true });
    return () => {
      rail.removeEventListener("wheel", wheel);
      rail.removeEventListener("scroll", animateScroll);
      clearTimeout(settle);
      rail.style.removeProperty("--card-scale");
      rail.style.removeProperty("--card-time");
    };
  }, [activeSlug]);

  useLayoutEffect(() => {
    const container = list.current;
    if (!container) return;
    if (!activeSlug) {
      if (lastOpened.current) {
        const item = container.querySelector<HTMLAnchorElement>('[data-slug="' + CSS.escape(lastOpened.current) + '"] a');
        item?.focus({ preventScroll: true });
        lastOpened.current = null;
      }
      return;
    }
    // The open project renders as a fixed layer (ProjectOverlay), so the
    // archive keeps its place underneath and is shown again on close.
  }, [activeSlug]);

  const activeProject = activeSlug ? visible.find(project => getSlug(project) === activeSlug) : undefined;

  function openProject(event: MouseEvent<HTMLAnchorElement>, project: Project) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    lastOpened.current = getSlug(project);
    window.history.pushState({ archiveProject: true }, "", event.currentTarget.href);
  }

  return (
    <section id="projects" aria-label="Projects" className={styles.archive}>
      <ul className={styles.items} ref={list} data-expanded={Boolean(activeSlug)}>
        {visible.map(project => {
          const slug = getSlug(project);
          const query = search.toString();
          const href = "/projects/" + encodeURIComponent(slug) + (query ? "?" + query : "");
          return <li key={project.id} className={styles.item} data-slug={slug}>
            <ProjectCard project={project} href={href} onOpen={event => openProject(event, project)} />
          </li>;
        })}
      </ul>
      {visible.length === 0 && <p className={styles.empty} role="status">No projects found.</p>}
      {activeProject && <ProjectOverlay key={activeSlug} project={activeProject} onClose={() => window.history.back()} />}
    </section>
  );
}

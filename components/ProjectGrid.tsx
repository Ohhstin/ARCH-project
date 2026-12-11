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
  const openingHeight = useRef(0);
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
    const desktop = window.matchMedia("(min-width: 1025px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setTimeout>;
    let frame = 0;
    let previousY = window.scrollY;
    let lastTime = performance.now();
    function update() {
      if (!container || !desktop.matches) return;
      const now = performance.now();
      const position = window.scrollY;
      const range = document.documentElement.scrollHeight - window.innerHeight;
      container.style.transformOrigin = '50% ' + (range > 0 ? 100 * position / range : 0) + '%';
      if (!reduce.matches && position !== previousY) {
        const speed = Math.abs(position - previousY) * 16 / Math.max(now - lastTime, 1);
        const scale = 0.752 - 0.132 * Math.min(speed / 44, 1);
        container.style.setProperty("--archive-scale", String(scale));
        container.style.setProperty("--scale-time", "600ms");
        clearTimeout(timer);
        timer = setTimeout(() => {
          container.style.setProperty("--archive-scale", ".752");
          container.style.setProperty("--scale-time", "1200ms");
        }, 400);
      }
      lastTime = now;
      previousY = position;
    }
    function onScroll() {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(); });
    }
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      container.style.removeProperty("--archive-scale");
      container.style.removeProperty("--scale-time");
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
    const row = container.querySelector<HTMLElement>('[data-open="true"]');
    if (!row) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (openingHeight.current && !reducedMotion && window.innerWidth >= 768) {
      row.animate([{ height: openingHeight.current + "px" }, { height: row.offsetHeight + "px" }], {
        duration: 780, easing: "cubic-bezier(.45,0,.55,1)"
      });
    }
    const top = row.offsetTop - (window.innerWidth >= 1025 ? innerHeight * .12 - 60 : 38);
    window.scrollTo({ top: Math.max(0, top), behavior: reducedMotion ? "instant" : "smooth" });
    row.focus({ preventScroll: true });
  }, [activeSlug]);

  function openProject(event: MouseEvent<HTMLAnchorElement>, project: Project) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openingHeight.current = event.currentTarget.offsetHeight;
    lastOpened.current = getSlug(project);
    window.history.pushState({ archiveProject: true }, "", event.currentTarget.href);
  }

  return (
    <section id="projects" aria-label="Projects" className={styles.archive}>
      <ul className={styles.items} ref={list} data-expanded={Boolean(activeSlug)}>
        {visible.map(project => {
          const slug = getSlug(project);
          const open = slug === activeSlug;
          const query = search.toString();
          const href = "/projects/" + encodeURIComponent(slug) + (query ? "?" + query : "");
          return <li key={project.id} className={styles.item} data-slug={slug} data-open={open} tabIndex={open ? -1 : undefined}>
            {open ? <ProjectOverlay project={project} onClose={() => window.history.back()} />
              : <ProjectCard project={project} href={href} onOpen={event => openProject(event, project)} />}
          </li>;
        })}
      </ul>
      {visible.length === 0 && <p className={styles.empty} role="status">No projects found.</p>}
    </section>
  );
}

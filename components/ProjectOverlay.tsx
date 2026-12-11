"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, type CSSProperties, type MouseEvent } from "react";
import type { Project } from "@/lib/cms-data";
import styles from "./ProjectOverlay.module.css";

const channels = [
  { name: "Email", symbol: "✉", target: "mailto:?body=" },
  { name: "Facebook", symbol: "f", target: "https://www.facebook.com/sharer/sharer.php?u=" },
  { name: "LinkedIn", symbol: "in", target: "https://www.linkedin.com/sharing/share-offsite/?url=" },
  { name: "X", symbol: "𝕏", target: "https://twitter.com/intent/tweet?url=" },
] as const;

export default function ProjectOverlay({ project, onClose }: { project: Project; onClose?: () => void }) {
  const router = useRouter();
  const rail = useRef<HTMLDivElement>(null);
  const pointer = useRef<{ x: number; startScroll: number; dragged: boolean } | null>(null);
  const images = [...new Set(project.images?.filter(src => src && src !== project.imageUrl))];
  const ratio = project.imageWidth && project.imageHeight ? project.imageWidth / project.imageHeight : 16 / 9;
  const facts = [
    ["Client", project.client],
    ["Typology", project.typology || project.projectType],
    ["Status", project.status],
  ].filter(([, value]) => value);

  function movePanel(direction: number) {
    const element = rail.current;
    if (!element) return;
    const vertical = getComputedStyle(element).flexDirection === "column";
    const panels = Array.from(element.querySelectorAll<HTMLElement>("[data-panel]"));
    const center = vertical ? window.innerHeight / 2 : element.getBoundingClientRect().left + element.clientWidth / 2;
    const offsets = panels.map(panel => {
      const bounds = panel.getBoundingClientRect();
      return vertical ? bounds.top + bounds.height / 2 - center : bounds.left + bounds.width / 2 - center;
    });
    const next = direction > 0 ? offsets.findIndex(offset => offset > 2) : offsets.findLastIndex(offset => offset < -2);
    if (next < 0) return;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    if (vertical) panels[next].scrollIntoView({ block: "center", behavior });
    else element.scrollBy({ left: offsets[next], behavior });
  }

  useEffect(() => {
    const element = rail.current;
    if (!element) return;
    function wheel(event: WheelEvent) {
      if (!element || event.ctrlKey || getComputedStyle(element).flexDirection === "column") return;
      if (Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientWidth : 1;
      const delta = event.deltaY * scale;
      const before = element.scrollLeft;
      element.scrollLeft += delta;
      if (before !== element.scrollLeft) event.preventDefault();
    }
    function key(event: KeyboardEvent) {
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return;
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest("input,select,textarea,[role='combobox']"))) return;
      if (event.key === "Escape") {
        if (onClose) onClose();
        else router.push("/");
      } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        movePanel(event.key === "ArrowLeft" ? -1 : 1);
      }
    }
    element.addEventListener("wheel", wheel, { passive: false });
    document.addEventListener("keydown", key);
    return () => {
      element.removeEventListener("wheel", wheel);
      document.removeEventListener("keydown", key);
    };
  }, [onClose, router]);

  function advanceAtEdge(event: MouseEvent) {
    const element = rail.current;
    if (!element || getComputedStyle(element).flexDirection === "column" || (event.target as HTMLElement).closest("a,button")) return;
    const x = event.clientX - element.getBoundingClientRect().left;
    if (x < .22 * element.clientWidth) movePanel(-1);
    else if (x > .78 * element.clientWidth) movePanel(1);
  }

  function resolveShare(event: MouseEvent<HTMLAnchorElement>, target: string) {
    const path = "/projects/" + encodeURIComponent(project.sourceSlug || project.id);
    event.currentTarget.href = target + encodeURIComponent(new URL(path, location.origin).href);
  }

  return (
    <article aria-label={project.title} className={styles.project} data-embedded={!!onClose}>
      <div
        ref={rail}
        className={styles.rail}
        style={{ "--ratio": ratio } as CSSProperties}
        onClick={advanceAtEdge}
        onClickCapture={event => {
          if (pointer.current?.dragged) {
            event.stopPropagation();
            event.preventDefault();
            pointer.current = null;
          }
        }}
        onPointerDown={event => {
          if (event.pointerType !== "mouse" || event.button !== 0) return;
          pointer.current = { x: event.clientX, startScroll: event.currentTarget.scrollLeft, dragged: false };
        }}
        onPointerMove={event => {
          const drag = pointer.current;
          if (!drag || !event.buttons || event.pointerType !== "mouse" || getComputedStyle(event.currentTarget).flexDirection === "column") return;
          const dx = event.clientX - drag.x;
          if (Math.abs(dx) <= 5 && !drag.dragged) return;
          drag.dragged = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          event.currentTarget.scrollLeft = drag.startScroll - dx;
        }}
        onPointerCancel={() => { pointer.current = null; }}
      >
        <div className={styles.firstPanel} data-panel>
          <button type="button" className={styles.cover} onClick={onClose || (() => router.push("/"))} aria-label="Return to projects" />
          <div className={styles.info}>
            <span className={styles.icon} aria-hidden="true" />
            <div className={styles.identity}>
              <h1>{project.title}</h1>
              <p className={styles.location}>{project.location}</p>
            </div>
            <div className={styles.facts}>
              {project.year && <p className={styles.year}>{project.year}</p>}
              <dl>{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
            </div>
            <div className={styles.share}>
              <p>Share</p>
              <div>{channels.map(channel => <a
                key={channel.name}
                aria-label={`Share ${project.title} via ${channel.name}`}
                href={channel.target}
                target={channel.name === "Email" ? undefined : "_blank"}
                rel="noopener noreferrer"
                onClick={event => resolveShare(event, channel.target)}
              >{channel.symbol}</a>)}</div>
            </div>
          </div>
        </div>
        {project.description && <p className={styles.narrative} data-panel>{project.description}</p>}
        {images.map((src, index) => <div key={src} role="img" aria-label={`${project.title}, view ${index + 2}`} className={styles.galleryImage} data-panel />)}
      </div>
    </article>
  );
}

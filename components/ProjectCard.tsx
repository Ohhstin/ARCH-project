import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import type { Project } from "@/lib/projects";
import ExpandedPhoto from "./ExpandedPhoto";
import { sampleSections } from "./project-story";
import styles from "./ProjectArchive.module.css";

interface ProjectCardProps {
  project: Project;
  open: boolean;
  onToggle: () => void;
}

function motion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
}

export default function ProjectCard({ project, open, onToggle }: ProjectCardProps) {
  const location = project.location || project.client;
  const photos = [...new Set([project.imageUrl, ...(project.images ?? [])].filter(Boolean))];
  // Older projects have no saved image size, so read it from the loaded cover.
  const [loaded, setLoaded] = useState<{ src: string; ratio: number } | null>(null);
  const ratio = project.imageWidth && project.imageHeight
    ? project.imageWidth / project.imageHeight
    : loaded && loaded.src === photos[0] ? loaded.ratio : 1;
  const trigger = useRef<HTMLButtonElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);

  function move(direction: number) {
    const el = strip.current;
    if (!el || closing.current) return;
    const current = Math.round(el.scrollLeft / el.clientWidth);
    const target = current + direction;
    if (target < 0 || target >= el.childElementCount) return;
    el.scrollTo({ left: target * el.clientWidth, behavior: motion() });
  }

  async function toggle() {
    if (closing.current) return;
    const button = trigger.current;
    button?.focus({ preventScroll: true });

    // Fade the visible panel before removing it, even if the reveal is mid-flight.
    const card = strip.current?.parentElement;
    if (open && card && motion() === "smooth") {
      closing.current = true;
      const details = card.querySelectorAll(`.${styles.copy}, .${styles.controls}`);
      const fades = Array.from(details, element => element.animate(
        [{ opacity: getComputedStyle(element).opacity }, { opacity: 0 }],
        { duration: 140, easing: "ease-out", fill: "forwards" },
      ));
      await Promise.allSettled(fades.map(fade => fade.finished));
      closing.current = false;
      if (!button?.isConnected || button.getAttribute("aria-expanded") !== "true") return;
    }

    setIndex(0);
    onToggle();
  }

  useLayoutEffect(() => {
    if (!open) return;
    const item = trigger.current?.closest("li");
    const archive = item?.closest("ul");
    if (!item || !archive) return;
    const center = () => item.scrollIntoView({
      inline: "center", block: "nearest", behavior: motion(),
    });
    center();
    // Photos that load on the way can change card widths, so settle once more.
    archive.addEventListener("scrollend", center, { once: true });
    return () => archive.removeEventListener("scrollend", center);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const archive = strip.current?.closest("ul");
    if (!archive) return;
    // Native horizontal gestures stay on the strip. Map a mouse wheel gesture
    // to one panel, ignoring the trailing momentum of the same gesture.
    let lastWheel = -Infinity;
    function wheel(event: WheelEvent) {
      if (event.ctrlKey) return;
      const horizontal = event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY);
      if (horizontal && event.target instanceof Node && strip.current?.contains(event.target)) return;
      const copy = event.target instanceof Element && event.target.closest<HTMLElement>(`.${styles.copy}`);
      if (!horizontal && copy && copy.scrollHeight > copy.clientHeight &&
          (event.deltaY < 0 ? copy.scrollTop > 0 : copy.scrollTop + copy.clientHeight < copy.scrollHeight - 1)) return;
      event.preventDefault();
      const now = performance.now();
      if (now - lastWheel > 180) move(Math.sign(horizontal ? event.deltaX || event.deltaY : event.deltaY));
      lastWheel = now;
    }
    archive.addEventListener("wheel", wheel, { passive: false });
    return () => archive.removeEventListener("wheel", wheel);
  }, [open]);

  const stories = [
    { heading: project.typology || project.projectType || "Overview", text: [project.description || "Project description coming soon."] },
    ...(project.sections ?? sampleSections).map(section => ({
      heading: section.title,
      text: section.text.split(/\n\s*\n/).map(paragraph => paragraph.trim()).filter(Boolean),
    })),
  ];
  // Each story sits beside a photo; any further photos get a panel to themselves.
  const panels = open
    ? Array.from({ length: Math.max(stories.length, photos.length) }, (_, i) => stories[i] ?? null)
    : null;

  return (
    <div className={styles.slot} style={{ "--ratio": ratio } as CSSProperties}>
      <div className={styles.card}
        onKeyDown={event => {
          if (!open) return;
          if (event.key === "Escape") toggle();
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            move(event.key === "ArrowRight" ? 1 : -1);
          }
        }}>
        <div ref={strip} className={styles.strip}
          role={open ? "region" : undefined} aria-label={open ? project.title : undefined}
          onScroll={event => {
            const el = event.currentTarget;
            if (open && el.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth));
          }}>
          {(panels ?? [null]).map((panel, i) => (
            <div className={styles.panel} key={i}>
              <div className={styles.cover} data-empty={photos.length === 0 || undefined} data-photo-only={(open && !panel) || undefined}>
                {photos.length > 0 && <Image src={photos[i] ?? photos[0]} alt={photos[i] ? project.title : ""} fill
                  sizes="(max-width: 740px) 135vw, 1200px" draggable={false} className={styles.photo}
                  onLoad={i === 0 ? event => {
                    const { naturalWidth, naturalHeight } = event.currentTarget;
                    if (naturalWidth && naturalHeight) setLoaded({ src: photos[0], ratio: naturalWidth / naturalHeight });
                  } : undefined} />}
                {open && photos.length > 0 && <button type="button" className={styles.expand}
                  aria-label="Expand photo" onClick={() => setExpanded(photos[i] ?? photos[0])} />}
              </div>
              {panel && <div className={styles.copy}>
                {panel.heading && <h2>{panel.heading}</h2>}
                {panel.text.map((text, n) => <p key={n}>{text}</p>)}
              </div>}
            </div>
          ))}
        </div>
        <div className={styles.caption}>
          <button ref={trigger} type="button" className={styles.trigger} aria-expanded={open}
            aria-label={project.title} onClick={toggle}>
            <span className={styles.icon} data-logo={Boolean(project.iconUrl) || undefined} aria-hidden="true">
              {project.iconUrl && <Image src={project.iconUrl} alt="" fill sizes="42px" draggable={false} />}
            </span>
            <span className={styles.label}>
              <span className={styles.title}>{project.title}</span>
              {location && <span className={styles.place}>{location}</span>}
            </span>
          </button>
          {panels && <div className={styles.controls}>
            <button type="button" aria-label="Previous section" aria-disabled={index === 0} onClick={() => move(-1)}><ArrowLeft /></button>
            <span aria-live="polite">{index + 1} / {panels.length}</span>
            <button type="button" aria-label="Next section" aria-disabled={index === panels.length - 1} onClick={() => move(1)}><ArrowRight /></button>
            <button type="button" aria-label="Close project" onClick={toggle}><X /></button>
          </div>}
        </div>
      </div>
      {expanded && <ExpandedPhoto src={expanded} alt={project.title} onClose={() => setExpanded(null)} />}
    </div>
  );
}

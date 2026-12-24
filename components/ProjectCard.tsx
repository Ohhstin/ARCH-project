import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import type { Project } from "@/lib/cms-data";
import ExpandedPhoto from "./ExpandedPhoto";
import { projectPages, projectPhotos, type ProjectPage } from "@/lib/project-pages";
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

/** Where an object-fit: contain photo is actually drawn, on screen. */
function drawnPhoto(photo: HTMLImageElement) {
  const box = photo.getBoundingClientRect();
  const scale = Math.min(box.width / photo.naturalWidth, box.height / photo.naturalHeight);
  const [x, y] = getComputedStyle(photo).objectPosition.split(" ").map(value => parseFloat(value) / 100);
  const width = photo.naturalWidth * scale;
  return {
    box, width,
    x: box.x + (box.width - width) * x,
    y: box.y + (box.height - photo.naturalHeight * scale) * y,
  };
}

/** The parts of a card that move when it opens: its first photo and its title. */
function movingParts(card: HTMLElement) {
  const photo = card.querySelector<HTMLImageElement>(`.${styles.photo}`);
  return { photo: photo?.naturalWidth ? photo : null, title: card.querySelector<HTMLElement>(`.${styles.trigger}`)! };
}

function measure(card: HTMLElement) {
  const { photo, title } = movingParts(card);
  const scrolled = card.querySelector(`.${styles.strip}`)?.scrollLeft ?? 0;
  const drawn = photo && drawnPhoto(photo);
  const { x, y } = title.getBoundingClientRect();
  // Closing from a later page brings the first photo back into view.
  return { photo: drawn && { x: drawn.x + scrolled, y: drawn.y, width: drawn.width }, title: { x, y } };
}

export default function ProjectCard({ project, open, onToggle }: ProjectCardProps) {
  const location = project.location || project.client;
  const photos = projectPhotos(project);
  // Only covers have a saved size, and older ones don't, so read the rest from the loaded photos.
  const [loaded, setLoaded] = useState<Record<string, number>>({});
  const ratio = project.imageWidth && project.imageHeight
    ? project.imageWidth / project.imageHeight
    : loaded[photos[0]] ?? 1;
  const trigger = useRef<HTMLButtonElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const card = useRef<HTMLDivElement>(null);
  const before = useRef<ReturnType<typeof measure>>(null);
  const moves = useRef<Animation[]>([]);
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState<{ src: string; opening: number } | null>(null);
  const openings = useRef(0);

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
    if (open && card.current && motion() === "smooth") {
      closing.current = true;
      const details = card.current.querySelectorAll(`.${styles.copy}, .${styles.controls}`);
      const fades = Array.from(details, element => element.animate(
        [{ opacity: getComputedStyle(element).opacity }, { opacity: 0 }],
        { duration: 100, easing: "ease-out", fill: "forwards" },
      ));
      await Promise.allSettled(fades.map(fade => fade.finished));
      closing.current = false;
      if (!button?.isConnected || button.getAttribute("aria-expanded") !== "true") return;
    }

    if (card.current && motion() === "smooth") before.current = measure(card.current);
    setIndex(0);
    onToggle();
  }

  // The card takes its new layout at once, then the photo and title travel there from
  // where they were. Only transforms move, so no frame has to lay the page out again.
  useLayoutEffect(() => {
    const from = before.current;
    before.current = null;
    if (!from || !card.current) return;
    moves.current.forEach(move => move.cancel());
    const { photo, title } = movingParts(card.current);
    // The same timing as the CSS transitions that run alongside.
    const [time, ...curve] = getComputedStyle(card.current).getPropertyValue("--expand").trim().split(" ");
    const timing = { duration: parseFloat(time) * (time.endsWith("ms") ? 1 : 1000), easing: curve.join(" ") };
    if (!timing.duration) return;
    // Cards are slightly smaller while the row is moving.
    const zoom = card.current.getBoundingClientRect().width / card.current.offsetWidth;
    moves.current = [];
    if (photo && from.photo) {
      const to = drawnPhoto(photo);
      const scale = from.photo.width / to.width;
      const x = (from.photo.x - to.box.x - scale * (to.x - to.box.x)) / zoom;
      const y = (from.photo.y - to.box.y - scale * (to.y - to.box.y)) / zoom;
      moves.current.push(photo.animate(
        [{ transform: `translate(${x}px, ${y}px) scale(${scale})` }, { transform: "none" }], timing));
    }
    const now = title.getBoundingClientRect();
    const x = (from.title.x - now.x) / zoom;
    const y = (from.title.y - now.y) / zoom;
    moves.current.push(title.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], timing));
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const item = trigger.current?.closest("li");
    const archive = item?.closest("ul");
    if (!item || !archive) return;
    const center = () => item.scrollIntoView({
      inline: "center", block: "nearest", behavior: motion(),
    });
    const recenter = () => item.scrollIntoView({ inline: "center", block: "nearest", behavior: "instant" });
    center();
    window.addEventListener("resize", recenter);
    // Photos that load on the way can change card widths, so settle once more.
    archive.addEventListener("scrollend", center, { once: true });
    return () => {
      archive.removeEventListener("scrollend", center);
      window.removeEventListener("resize", recenter);
    };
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

  const photoRatio = (photo?: string) => photo === photos[0] ? ratio : photo ? loaded[photo] : 1;
  const panels: (ProjectPage | null)[] = open ? projectPages(project, project.sections ?? sampleSections) : [null];

  return (
    <div className={styles.slot} style={{ "--ratio": ratio } as CSSProperties}>
      <div ref={card} className={styles.card} data-card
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
          {panels.map((panel, i) => {
            const photo = panel ? panel.photo : photos[0];
            return <div className={styles.panel} key={i}
              style={{ "--photo-ratio": photoRatio(photo) } as CSSProperties}>
              <div className={styles.cover} data-empty={!photo || undefined} data-photo-only={panel?.blocks.length === 0 || undefined}>
                {photo && <Image src={photo} alt={panel?.repeated ? "" : project.title} fill
                  sizes="(max-width: 740px) 135vw, 1200px" draggable={false} className={styles.photo}
                  loading={open && Math.abs(i - index) <= 1 ? "eager" : "lazy"}
                  onLoad={event => {
                    const { naturalWidth, naturalHeight } = event.currentTarget;
                    if (naturalWidth && naturalHeight) setLoaded(sizes => ({ ...sizes, [photo]: naturalWidth / naturalHeight }));
                  }} />}
                {panel && photo && <button type="button" className={styles.expand}
                  aria-label="Expand photo" onClick={() => setExpanded({ src: photo, opening: ++openings.current })} />}
              </div>
              {panel && panel.blocks.length > 0 && <div className={styles.copy}>
                {panel.blocks.map((block, n) => block.style === "title"
                  ? <h2 key={n}>{block.text}</h2>
                  : block.text.split(/\n\s*\n/).map((paragraph, k) =>
                    <p key={`${n}-${k}`} data-large={block.style === "large" || undefined}>{paragraph.trim()}</p>))}
              </div>}
            </div>;
          })}
        </div>
        <div className={styles.caption}
          style={{ "--photo-ratio": panels[index]?.blocks.length ? photoRatio(panels[index].photo) : undefined } as CSSProperties}>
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
          {open && <div className={styles.controls}>
            <button type="button" aria-label="Previous section" aria-disabled={index === 0} onClick={() => move(-1)}><ArrowLeft /></button>
            <span aria-live="polite">{index + 1} / {panels.length}</span>
            <button type="button" aria-label="Next section" aria-disabled={index === panels.length - 1} onClick={() => move(1)}><ArrowRight /></button>
            <button type="button" aria-label="Close project" onClick={toggle}><X /></button>
          </div>}
        </div>
      </div>
      {/* Keyed by opening, so a photo tapped again while it fades out opens afresh. */}
      {expanded && <ExpandedPhoto key={expanded.opening} src={expanded.src} alt={project.title}
        onClose={() => setExpanded(current => current === expanded ? null : current)} />}
    </div>
  );
}

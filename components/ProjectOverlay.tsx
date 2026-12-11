"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import type { Project } from "@/lib/cms-data";
import styles from "./ProjectOverlay.module.css";

const channels = [
  { name: "Email", symbol: "✉", target: "mailto:?body=" },
  { name: "Facebook", symbol: "f", target: "https://www.facebook.com/sharer/sharer.php?u=" },
  { name: "LinkedIn", symbol: "in", target: "https://www.linkedin.com/sharing/share-offsite/?url=" },
  { name: "X", symbol: "𝕏", target: "https://twitter.com/intent/tweet?url=" },
] as const;

// Must match the exit timings in ProjectOverlay.module.css.
const EXIT_MS = 1100;

/** Image with a grey placeholder behind it, so empty or missing URLs keep the layout. */
function Figure({ src, alt, caption, priority }: { src?: string; alt: string; caption?: string; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <figure className={styles.figure}>
      <div className={styles.frame}>
        {src && !failed && (
          // eslint-disable-next-line @next/next/no-img-element -- CMS images have unknown sizes and hosts.
          <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} />
        )}
        <span className={styles.copyright} aria-hidden="true">©</span>
        {caption && <figcaption>{caption}</figcaption>}
      </div>
    </figure>
  );
}

/** Splits CMS text on blank lines into paragraphs. */
const paragraphs = (text?: string) => (text ?? "").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);

export default function ProjectOverlay({ project, onClose }: { project: Project; onClose?: () => void }) {
  const router = useRouter();
  const embedded = Boolean(onClose);
  const root = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);

  const images = [...new Set(project.images?.filter(src => src && src !== project.imageUrl))];
  const body = paragraphs(project.description);
  const studio = project.client || "END Design Labs";
  const facts = [
    ["Location", project.location],
    ["Year", project.year],
    ["Client", project.client],
    ["Typology", project.typology || project.projectType],
    ["Status", project.status],
  ].filter(([, value]) => value) as [string, string][];

  const close = useCallback(() => {
    if (closing) return;
    const leave = () => (onClose ? onClose() : router.push("/"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return leave();
    setClosing(true);
    window.setTimeout(leave, EXIT_MS);
  }, [closing, onClose, router]);

  useEffect(() => {
    root.current?.focus({ preventScroll: true });
    function key(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) close();
    }
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [close]);

  // Freeze the page behind the overlay; the overlay scrolls on its own.
  useEffect(() => {
    if (!embedded) return;
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = "hidden";
    return () => { html.style.overflow = previous; };
  }, [embedded]);

  function resolveShare(event: MouseEvent<HTMLAnchorElement>, target: string) {
    const path = "/projects/" + encodeURIComponent(project.sourceSlug || project.id);
    event.currentTarget.href = target + encodeURIComponent(new URL(path, location.origin).href);
  }

  return (
    <div
      ref={root}
      className={styles.layer}
      data-embedded={embedded}
      data-closing={closing}
      role={embedded ? "dialog" : undefined}
      aria-modal={embedded || undefined}
      aria-label={project.title}
      tabIndex={-1}
    >
      <button type="button" className={styles.close} onClick={close} aria-label="Close project">
        <span aria-hidden="true">×</span>
      </button>

      <article className={styles.article}>
        <header className={styles.header}>
          <p className={styles.kicker}>{project.typology || project.projectType || "Project"}</p>
          <h1>{project.title}</h1>
          {facts.length > 0 && (
            <dl className={styles.facts}>
              {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
          )}
        </header>

        <div className={styles.hero}>
          <Figure src={project.imageUrl} alt={project.title} priority />
        </div>

        <section className={styles.section}>
          <h2>{body.length ? "About the Project" : project.title}</h2>
          {body.length
            ? body.map((text, index) => <p key={index}>{text}</p>)
            : <p className={styles.muted}>A description for this project is coming soon.</p>}
        </section>

        {images.length > 0 && (
          <section className={styles.gallery} aria-label="Gallery">
            {images.map((src, index) => (
              <div key={src} className={styles.entry}>
                <h3>{project.title} – View {index + 2} / {studio}</h3>
                <Figure src={src} alt={`${project.title}, view ${index + 2}`} caption={`${project.title} / ${studio}. Image © ${studio}`} />
              </div>
            ))}
          </section>
        )}

        <footer className={styles.footer}>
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
          <button type="button" className={styles.back} onClick={close}>← Back to projects</button>
        </footer>
      </article>
    </div>
  );
}

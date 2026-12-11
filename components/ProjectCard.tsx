import Link from "next/link";
import type { MouseEvent } from "react";
import type { Project } from "@/lib/projects";
import styles from "./ProjectArchive.module.css";

interface ProjectCardProps {
  project: Project;
  href: string;
  onOpen: (event: MouseEvent<HTMLAnchorElement>) => void;
}

export default function ProjectCard({ project, href, onOpen }: ProjectCardProps) {
  const location = project.location || project.client;
  const ratio = project.imageWidth && project.imageHeight
    ? project.imageWidth / project.imageHeight
    : 16 / 9;

  return (
    <Link href={href} prefetch={false} onClick={onOpen} className={styles.card} aria-label={project.title}>
      <span className={styles.cover} style={{ aspectRatio: ratio }} aria-hidden="true" />
      <span className={styles.caption}>
        <span className={styles.icon} aria-hidden="true" />
        <span className={styles.label}>
          <span className={styles.title}>{project.title}</span>
          {location && <span className={styles.place}>{location}</span>}
        </span>
      </span>
    </Link>
  );
}

"use client";

import { useId, useRef, useState } from "react";
import type { PointerEvent } from "react";
import styles from "./StudioPages.module.css";

type Study = { title: string; body: string };

export default function StudioStudies({ studies }: { studies: Study[] }) {
  const galleryId = useId();
  const [open, setOpen] = useState<number | null>(null);
  const drag = useRef<{ x: number; scroll: number } | null>(null);
  const wasDragged = useRef(false);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    wasDragged.current = false;
    if (event.pointerType === "mouse" && event.button === 0) {
      drag.current = { x: event.clientX, scroll: event.currentTarget.scrollLeft };
    }
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    const offset = event.clientX - drag.current.x;
    if (Math.abs(offset) > 4) {
      wasDragged.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.scrollLeft = drag.current.scroll - offset;
    }
  }

  return (
    <div className={styles.track} onPointerDown={startDrag} onPointerMove={moveDrag}
      onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}
      onPointerLeave={() => { if (!wasDragged.current) drag.current = null; }}>
      {studies.map((study, index) => (
        <article className={styles.study} key={index}>
          <button type="button" aria-controls={`${galleryId}-${index}`} aria-expanded={open === index}
            onClick={(event) => {
              if (event.detail > 0 && wasDragged.current) return;
              setOpen(open === index ? null : index);
            }}>
            <span className={styles.studyImage} aria-hidden="true" />
            <span className={styles.studyName}>{study.title}<span className={styles.plus} aria-hidden="true">+</span></span>
          </button>
          <div id={`${galleryId}-${index}`} className={styles.reveal} data-open={open === index} inert={open !== index}>
            <div><p>{study.body}</p></div>
          </div>
        </article>
      ))}
    </div>
  );
}

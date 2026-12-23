import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { X } from "lucide-react";
import styles from "./ProjectArchive.module.css";

interface ExpandedPhotoProps {
  src: string;
  alt: string;
  onClose: () => void;
}

export default function ExpandedPhoto({ src, alt, onClose }: ExpandedPhotoProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  // In the body, so scrolling over the photo doesn't reach the project behind it.
  return createPortal(
    <dialog ref={dialog} className={styles.expanded} aria-label={alt}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={onClose}
      // React still bubbles these to the card, where Escape closes the project.
      onKeyDown={event => event.stopPropagation()}>
      <div className={styles.expandedFrame}>
        <Image src={src} alt={alt} fill sizes="100vw" draggable={false} />
      </div>
      <button type="button" aria-label="Close photo" className={styles.expandedClose}><X /></button>
    </dialog>,
    document.body,
  );
}

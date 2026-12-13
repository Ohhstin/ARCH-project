"use client";

import { studioContact } from "@/lib/studio-contact";
import styles from "./PublicFooter.module.css";

export default function CTASection() {
  return (
    <footer id="footer" className={styles.footer} tabIndex={-1} aria-label="Contact">
      <div className={styles.groups}>
        <details name="studio-contact">
          <summary>Email</summary>
          <div className={styles.entry}><span>New projects</span><a href={`mailto:${studioContact.inquiries}`}>{studioContact.inquiries}</a></div>
        </details>
        <details name="studio-contact">
          <summary>Office</summary>
          <div className={styles.entry}><address>END Design Labs{studioContact.address.map(line => <span key={line} className={styles.addressLine}>{line}</span>)}</address></div>
        </details>
      </div>
      <button className={styles.top} type="button" onClick={() => window.scrollTo({
        top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      })}>Back to top</button>
    </footer>
  );
}

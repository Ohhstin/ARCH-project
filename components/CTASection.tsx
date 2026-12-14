"use client";

import { studioContact } from "@/lib/studio-contact";
import styles from "./PublicFooter.module.css";

export default function CTASection({ compact = false, backToTop = !compact }: { compact?: boolean; backToTop?: boolean }) {
  return (
    <footer id="footer" className={styles.footer} data-compact={compact} tabIndex={-1} aria-label="Contact">
      <div className={styles.groups}>
        <details name="studio-contact">
          <summary>Email</summary>
          <div className={styles.entry}><span>New projects</span><a href={`mailto:${studioContact.inquiries}`}>{studioContact.inquiries}</a></div>
        </details>
        <details name="studio-contact">
          <summary>Office</summary>
          <div className={styles.entry}><address>END Design Labs{studioContact.address.map(line => <span key={line} className={styles.addressLine}>{line}</span>)}</address></div>
        </details>
        {studioContact.socials.map(({ name, href }) => (
          <details key={name} name="studio-contact">
            <summary>{name}</summary>
            <div className={styles.entry}>
              <a href={href}>END Design Labs on {name}</a>
            </div>
          </details>
        ))}
      </div>
      {backToTop && <button className={styles.top} type="button" onClick={() => window.scrollTo({
        top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      })}>Back to top</button>}
    </footer>
  );
}

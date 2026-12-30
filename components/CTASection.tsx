"use client";

import { useStudio } from "@/components/studio-context";
import { studioNames } from "@/lib/studio";
import { studioContact } from "@/lib/studio-contact";
import styles from "./PublicFooter.module.css";

export default function CTASection({ compact = false, backToTop = !compact }: { compact?: boolean; backToTop?: boolean }) {
  const studio = useStudio();
  return (
    <footer id="footer" className={styles.footer} data-compact={compact} tabIndex={-1} aria-label="Contact">
      <div className={styles.groups}>
        <details name="studio-contact">
          <summary>Email</summary>
          <div className={styles.entry}><span>New projects</span><a href={`mailto:${studioContact.inquiries[studio]}`}>{studioContact.inquiries[studio]}</a></div>
        </details>
        <details name="studio-contact">
          <summary>Office</summary>
          <div className={styles.entry}><address>{[studioNames[studio], ...studioContact.address].map(line => <span key={line} className={styles.addressLine}>{line}</span>)}</address></div>
        </details>
        <details name="studio-contact">
          <summary>Socials</summary>
          <div className={`${styles.entry} ${styles.socialEntry}`}>
            <a href={studioContact.instagram[studio]}>Instagram</a>
            {studioContact.socials.map(({ name, href }) => (
              <a key={name} href={href}>{name}</a>
            ))}
            <details className={styles.whatsapp}>
              <summary>Whatsapp</summary>
              <div className={styles.numbers}>
                {studioContact.whatsapp.map(number => (
                  <a key={number} href={`https://wa.me/${number.replace(/\D/g, "")}`} aria-label={`WhatsApp ${number}`}>{number}</a>
                ))}
              </div>
            </details>
          </div>
        </details>
      </div>
      {backToTop && <button className={styles.top} type="button" onClick={() => window.scrollTo({
        top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      })}>Back to top</button>}
    </footer>
  );
}

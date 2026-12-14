import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import CTASection from "@/components/CTASection";
import PageTransition from "@/components/PageTransition";
import { studioContact } from "@/lib/studio-contact";
import ContactForm from "./ContactForm";
import styles from "./Contact.module.css";

export const metadata: Metadata = {
  title: "Contact | END Design Labs",
  description: "Get in touch with END Design Labs in Thiruvananthapuram.",
};

export default function ContactPage() {
  return (
    <div className="studio-shell">
      <Navbar active="/contact" />
      <PageTransition>
        <main className={styles.layout}>
          <div className={styles.intro}>
            <div>
              <h1>Let’s talk about your project.</h1>
              <p>Get in touch for a new project, a collaboration, or a general inquiry.</p>
            </div>
            <dl className={styles.details}>
              <div>
                <dt>Studio address</dt>
                <dd><address>END Design Labs<br />{studioContact.address.map(line => <span key={line}>{line}</span>)}</address></dd>
              </div>
              <div>
                <dt>General and project inquiries</dt>
                <dd><a href={`mailto:${studioContact.inquiries}`}>{studioContact.inquiries}</a></dd>
              </div>
              <div>
                <dt>Careers, CVs and portfolios</dt>
                <dd><a href={`mailto:${studioContact.careers}`}>{studioContact.careers}</a></dd>
              </div>
            </dl>
          </div>
          <ContactForm />
        </main>
        <CTASection backToTop={false} />
      </PageTransition>
    </div>
  );
}

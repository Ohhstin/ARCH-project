import Navbar from "@/components/Navbar";
import CTASection from "@/components/CTASection";
import PageTransition from "@/components/PageTransition";
import { requestStudio } from "@/lib/request-studio";
import { studioNames } from "@/lib/studio";
import styles from "@/components/StudioJournal.module.css";

export default async function Careers() {
  const studio = await requestStudio();
  return <div className="studio-shell">
    <Navbar />
    <PageTransition>
      <main className={styles.page}>
        <h1>Careers</h1>
        <section className={styles.offices}>
          <div className={styles.figure} aria-hidden="true" />
          <h2>{studioNames[studio]} · Thiruvananthapuram</h2>
        </section>
        <section className={styles.jobs}>
          <h2>Open positions</h2>
          <p>No positions are currently listed.</p>
        </section>
      </main>
      <CTASection />
    </PageTransition>
  </div>;
}

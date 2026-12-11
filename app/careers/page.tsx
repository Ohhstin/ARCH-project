import Navbar from "@/components/Navbar";
import CTASection from "@/components/CTASection";
import styles from "@/components/StudioJournal.module.css";

export default function Careers() {
  return <div className="studio-shell">
    <Navbar />
    <main className={styles.page}>
      <h1>Careers</h1>
      <section className={styles.offices}>
        <div className={styles.figure} aria-hidden="true" />
        <h2>END Design Labs · Kochi</h2>
      </section>
      <section className={styles.jobs}>
        <h2>Open positions</h2>
        <p>No positions are currently listed.</p>
      </section>
    </main>
    <CTASection />
  </div>;
}

import Navbar from "@/components/Navbar";
import CTASection from "@/components/CTASection";
import { getProjects } from "@/lib/cms-data";
import StudioStudies from "./StudioStudies";
import styles from "./StudioPages.module.css";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const projects = await getProjects();
  return (
    <div className="studio-shell">
      <Navbar active="/about" />
      <main className={styles.about}>
        <div className={styles.intro}>
          <h1 className={styles.title}>About</h1>
          <div className={styles.columns}>
            <p>END Design Labs explores the spaces between buildings, landscapes and everyday life.</p>
            <p>Our studies range from the scale of a courtyard home to shared spaces for work and culture.</p>
          </div>
          <div className={styles.banner} aria-hidden="true" />
        </div>
        {projects.length > 0 && (
          <section className={styles.discipline}>
            <div className={styles.sectionHead}><h2>Architecture</h2></div>
            <StudioStudies studies={projects.map(({ title, description }) => ({ title, body: description }))} />
          </section>
        )}
      </main>
      <CTASection />
    </div>
  );
}

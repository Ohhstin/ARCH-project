import Link from "next/link";
import Navbar from "./Navbar";
import CTASection from "./CTASection";
import PageTransition from "./PageTransition";
import { getProjects } from "@/lib/cms-data";
import styles from "./StudioJournal.module.css";

export default async function StudioJournal({ section }: { section: "News" | "Sustainability" }) {
  const projects = await getProjects();
  const sustainability = section === "Sustainability";
  const entries = sustainability ? projects.filter(p => /sustainab|natural light/i.test(p.description)) : projects;
  return <div className="studio-shell">
    <Navbar />
    <PageTransition>
      <main className={styles.page}>
        <h1>{section}</h1>
        {entries.map(project => <article key={project.id} className={sustainability ? styles.study : styles.news}>
          <Link className={styles.figure} href={"/projects/" + encodeURIComponent(project.id)} aria-label={project.title} />
          <div className={styles.copy}><h2>{project.title}</h2><p>{project.description}</p>
            <Link href={"/projects/" + encodeURIComponent(project.id)}>View project +</Link>
          </div>
        </article>)}
      </main>
      <CTASection />
    </PageTransition>
  </div>;
}

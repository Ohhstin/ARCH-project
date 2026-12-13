import Navbar from "@/components/Navbar";
import CTASection from "@/components/CTASection";
import ProjectGrid from "@/components/ProjectGrid";
import PageTransition from "@/components/PageTransition";
import styles from "@/components/ProjectArchive.module.css";
import { getPortfolioProjects } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

export default async function Home() {
  const projects = await getPortfolioProjects();
  return <div className="studio-shell">
    <Navbar archive />
    <PageTransition className={styles.archivePage}>
      <main className={styles.archiveMain}><h1 className="sr-only">Projects</h1><ProjectGrid projects={projects} /></main>
      <CTASection compact />
    </PageTransition>
  </div>;
}

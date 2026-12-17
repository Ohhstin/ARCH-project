import Navbar from "@/components/Navbar";
import CTASection from "@/components/CTASection";
import ProjectGrid from "@/components/ProjectGrid";
import PageTransition from "@/components/PageTransition";
import styles from "@/components/ProjectArchive.module.css";
import { getPortfolioProjects } from "@/lib/portfolio";
import IntroLoader from "@/components/IntroLoader";
import { requestStudio } from "@/lib/request-studio";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [projects, studio] = await Promise.all([getPortfolioProjects(), requestStudio()]);
  return <>
  <IntroLoader studio={studio} />
  <div className="studio-shell">
    <Navbar archive />
    <PageTransition className={styles.archivePage}>
      <main className={styles.archiveMain}><h1 className="sr-only">Projects</h1><ProjectGrid projects={projects} /></main>
      <CTASection compact />
    </PageTransition>
  </div>
  </>;
}

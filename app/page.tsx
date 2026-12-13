import Navbar from "@/components/Navbar";
import CTASection from "@/components/CTASection";
import ProjectGrid from "@/components/ProjectGrid";
import PageTransition from "@/components/PageTransition";
import { getPortfolioProjects } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

export default async function Home() {
  const projects = await getPortfolioProjects();
  return <div className="studio-shell">
    <Navbar archive />
    <PageTransition>
      <main><h1 className="sr-only">Projects</h1><ProjectGrid projects={projects} /></main>
      <CTASection />
    </PageTransition>
  </div>;
}

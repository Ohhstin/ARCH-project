import { notFound } from "next/navigation";
import ProjectOverlay from "@/components/ProjectOverlay";
import { getPortfolioProjects } from "@/lib/portfolio";
import styles from "@/components/ProjectOverlay.module.css";

export const dynamic = "force-dynamic";

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const [{ slug }, projects] = await Promise.all([params, getPortfolioProjects()]);
  const project = projects.find(item => (item.sourceSlug || item.id) === slug);
  if (!project) notFound();

  return (
    <div className="studio-shell">
      {/* No site navbar: the dark project page has its own close button, like the archive overlay. */}
      <main className={styles.standalone}>
        <ProjectOverlay project={project} />
      </main>
    </div>
  );
}

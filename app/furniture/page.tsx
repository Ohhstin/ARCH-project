import type { Metadata } from "next";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import CTASection from "@/components/CTASection";
import PageTransition from "@/components/PageTransition";
import { getPortfolioProjects } from "@/lib/portfolio";
import { requestStudio } from "@/lib/request-studio";
import { studioNames } from "@/lib/studio";
import styles from "./Furniture.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const studio = await requestStudio();
  return { title: `Furniture | ${studioNames[studio]}` };
}

export default async function FurniturePage() {
  const projects = await getPortfolioProjects();
  const pieces = projects.filter(project =>
    project.disciplines?.some(discipline => discipline === "furniture" || discipline === "products"),
  );

  return (
    <div className="studio-shell">
      <Navbar active="/furniture" />
      <PageTransition>
        <main className={styles.showcase}>
          <h1>Furniture</h1>
          {pieces.length ? (
            <ul className={styles.grid}>
              {pieces.map(piece => {
                const photo = piece.imageUrl || piece.images?.[0];
                return (
                  <li key={piece.id}>
                    {photo && (
                      <div className={styles.photo}>
                        <Image src={photo} alt="" fill sizes="(max-width: 720px) 90vw, 42vw" />
                      </div>
                    )}
                    <h2>{piece.title}</h2>
                    {piece.description && <p>{piece.description}</p>}
                  </li>
                );
              })}
            </ul>
          ) : <p>Furniture pieces will be added here as they become available.</p>}
        </main>
        <CTASection />
      </PageTransition>
    </div>
  );
}

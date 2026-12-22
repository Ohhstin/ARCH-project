import Navbar from "@/components/Navbar";
import CTASection from "@/components/CTASection";
import PageTransition from "@/components/PageTransition";
import { getProjects } from "@/lib/cms-data";
import { requestStudio } from "@/lib/request-studio";
import { studioNames } from "@/lib/studio";
import StudioStudies from "./StudioStudies";
import styles from "./StudioPages.module.css";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const [projects, studio] = await Promise.all([getProjects(), requestStudio()]);
  return (
    <div className="studio-shell">
      <Navbar active="/about" />
      <PageTransition>
        <main className={styles.about}>
          <div className={styles.intro}>
            <h1 className={styles.title}>About</h1>
            <div className={styles.columns}>
              <div className={styles.aboutCopy}>
                <p>{studioNames[studio]} explores the spaces between buildings, landscapes and everyday life.</p>
                <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Integer facilisis efficitur tellus, ac feugiat neque tincidunt sed. Phasellus sit amet libero at nulla placerat accumsan.</p>
              </div>
              <div className={styles.aboutCopy}>
                <p>Our studies range from the scale of a courtyard home to shared spaces for work and culture.</p>
                <p>Vivamus posuere metus vel lectus tincidunt euismod. Nunc a nisi sit amet justo pulvinar luctus. Sed id elit a risus finibus sodales, vel convallis nisl varius. Mauris eget urna et lectus interdum dignissim.</p>
              </div>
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
      </PageTransition>
    </div>
  );
}

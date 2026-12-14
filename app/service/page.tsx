import Image from "next/image";
import Navbar from "@/components/Navbar";
import CTASection from "@/components/CTASection";
import PageTransition from "@/components/PageTransition";
import { getEmployees } from "@/lib/cms-data";
import styles from "../about/StudioPages.module.css";

export const dynamic = "force-dynamic";

export default async function ServicePage() {
  const employees = await getEmployees();
  return (
    <div className="studio-shell">
      <Navbar active="/people" />
      <PageTransition>
        <main className={styles.people}>
          <h1 className={styles.title}>People</h1>
          {employees.length > 0 && <>
            <nav className={styles.groupNav} aria-label="People groups"><a href="#kochi" aria-current="location">Kochi</a></nav>
            <section id="kochi" className={styles.team}>
              <h2>Kochi</h2>
              {employees.map(person => {
                const role = person.role.replace(/^\d+\.\s*/, "");
                const named = Boolean(person.name && person.name !== "Name of the person");
                return (
                  <div key={person.id} className={styles.person}>
                    <details>
                      <summary><span className={styles.personName}><span className={styles.plus} aria-hidden="true">+</span>
                        {named ? person.name : role.toLowerCase()}</span>{named && <span className={styles.role}>{role}</span>}</summary>
                      <div className={styles.inlinePortrait} aria-hidden="true">
                        {person.imageUrl && <Image src={person.imageUrl} alt="" fill sizes="210px" />}
                      </div>
                      <p>{person.bio || role}</p>
                    </details>
                    <div className={styles.portrait} aria-hidden="true">
                      {person.imageUrl && <Image src={person.imageUrl} alt="" fill sizes="(max-width: 1560px) 25vw, 390px" />}
                    </div>
                  </div>
                );
              })}
            </section>
          </>}
        </main>
        <CTASection backToTop={false} />
      </PageTransition>
    </div>
  );
}

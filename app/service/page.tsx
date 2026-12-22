import PeopleList from "./PeopleList";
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
          {employees.length > 0 && (
            <section id="kochi" className={styles.team}>
              <h2>Thiruvananthapuram</h2>
              <PeopleList employees={employees} />
            </section>
          )}
        </main>
        <CTASection backToTop={false} />
      </PageTransition>
    </div>
  );
}

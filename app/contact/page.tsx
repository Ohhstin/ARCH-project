import Navbar from "@/components/Navbar";
import CTASection from "@/components/CTASection";
import styles from "../about/StudioPages.module.css";

export default function ContactPage() {
  return (
    <div className="studio-shell">
      <Navbar active="/contact" />
      <main className={styles.intro}>
        <h1 className={styles.title}>Contact</h1>
        <p>END Design Labs<br />Kochi, India</p>
        <a href="mailto:studio@enddesign.example">studio@enddesign.example</a>
      </main>
      <CTASection />
    </div>
  );
}

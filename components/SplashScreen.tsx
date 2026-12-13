import { studioNames } from "@/lib/studio";
import styles from "./SplashScreen.module.css";

export default function SplashScreen() {
  return <main className={styles.splash} aria-label="Choose a studio">
    <a href="/end">{studioNames.end}</a>
    <span aria-hidden="true" />
    <a href="/muttom">{studioNames.muttom}</a>
  </main>;
}

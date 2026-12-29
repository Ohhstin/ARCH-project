import styles from "./RollWord.module.css";

const VIRAMA = /[\u0D4D\u094D\u09CD\u0BCD\u0C4D\u0CCD]$/;

// Whole visible letters: grapheme clusters, with Indic conjuncts kept together
// (റ + ് + റ draws as one shape, റ്റ, so it must not be split across spans).
function letters(text: string) {
  const result: string[] = [];
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)) {
    if (result.length && VIRAMA.test(result[result.length - 1])) result[result.length - 1] += segment;
    else result.push(segment);
  }
  return result;
}

function Letters({ text, malayalam = "" }: { text: string; malayalam?: string }) {
  return <>
    {letters(text).map((char, index) => char === " "
      ? <span key={index} className={styles.space} />
      : <span key={index} className={styles.letter} data-letter>{char}</span>)}
    {letters(malayalam).map((char, index) =>
      <span key={index} className={`${styles.letter} ${styles.tall} malayalam-tall`} lang="ml" data-letter>{char}</span>)}
  </>;
}

/** Decorative: give the surrounding link or heading the accessible name. */
export default function RollWord(props: { text: string; malayalam?: string }) {
  return <span className={styles.word} aria-hidden="true" data-roll-word>
    <span className={`${styles.row} ${styles.top}`} data-roll="top"><Letters {...props} /></span>
    <span className={`${styles.row} ${styles.bottom}`} data-roll="bottom"><Letters {...props} /></span>
  </span>;
}

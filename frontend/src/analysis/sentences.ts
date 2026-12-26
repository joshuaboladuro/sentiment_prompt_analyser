const LIST_NUMBER = /^\s*\d{1,2}[.)]\s*$/;
const TITLE = /\b(?:Mr|Mrs|Ms|Dr|Prof|St)\. *$/;

/** Splits text into trimmed sentences using the browser's own language rules. */
export function splitSentences(text: string): string[] {
  const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
  const sentences: string[] = [];
  // The browser ends a sentence after "1." and "Dr.", so those wait for the words they belong to.
  let waiting = "";
  for (const { segment } of segmenter.segment(text)) {
    waiting += segment;
    if (LIST_NUMBER.test(segment) || TITLE.test(segment)) continue;
    sentences.push(waiting);
    waiting = "";
  }
  return [...sentences, waiting].map((sentence) => sentence.trim()).filter(Boolean);
}

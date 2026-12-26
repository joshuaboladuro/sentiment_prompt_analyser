const LIST_NUMBER = /^\s*\d{1,2}[.)]\s*$/;

/** Splits text into trimmed sentences using the browser's own language rules. */
export function splitSentences(text: string): string[] {
  const segmenter = new Intl.Segmenter("en", { granularity: "sentence" });
  const sentences: string[] = [];
  let listNumber = "";
  for (const { segment } of segmenter.segment(text)) {
    if (LIST_NUMBER.test(segment)) {
      sentences.push(listNumber);
      listNumber = segment;
    } else {
      sentences.push(listNumber + segment);
      listNumber = "";
    }
  }
  return [...sentences, listNumber].map((sentence) => sentence.trim()).filter(Boolean);
}

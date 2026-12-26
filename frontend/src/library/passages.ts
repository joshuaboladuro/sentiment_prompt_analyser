import { splitSentences } from "@/analysis/sentences";

/** The embedding model reads about this much text before it starts ignoring the rest. */
export const MAX_PASSAGE_LENGTH = 600;

function cut(text: string): string[] {
  const pieces: string[] = [];
  for (let start = 0; start < text.length; start += MAX_PASSAGE_LENGTH) {
    pieces.push(text.slice(start, start + MAX_PASSAGE_LENGTH).trim());
  }
  return pieces.filter(Boolean);
}

/**
 * Splits one long line on sentence ends. The last sentence of a passage also opens the
 * next one when it fits, so an answer that falls across the join can still be found.
 */
function splitLine(line: string): string[] {
  if (line.length <= MAX_PASSAGE_LENGTH) return [line];

  const passages: string[] = [];
  let current: string[] = [];
  for (const sentence of splitSentences(line).flatMap(cut)) {
    if (current.length > 0 && [...current, sentence].join(" ").length > MAX_PASSAGE_LENGTH) {
      passages.push(current.join(" "));
      const last = current[current.length - 1];
      current = `${last} ${sentence}`.length <= MAX_PASSAGE_LENGTH ? [last] : [];
    }
    current.push(sentence);
  }
  return [...passages, current.join(" ")];
}

/** One passage per line, so a list of reviews stays one review each and long paragraphs are split. */
export function splitIntoPassages(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .flatMap(splitLine);
}

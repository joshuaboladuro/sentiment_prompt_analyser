import { topLabel, type SentimentResult } from "./types";

export interface MixedReading {
  positive: number;
  negative: number;
  total: number;
}

/**
 * Counts the sentences on each side when a message holds both a positive and a
 * negative one, because the overall score blends them into a single label.
 */
export function readMixed(sentences: SentimentResult[]): MixedReading | null {
  const labels = sentences.map((sentence) => topLabel(sentence.scores));
  const positive = labels.filter((label) => label === "positive").length;
  const negative = labels.filter((label) => label === "negative").length;
  if (positive === 0 || negative === 0) return null;
  return { positive, negative, total: sentences.length };
}

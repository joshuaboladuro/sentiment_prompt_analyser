import { similarity } from "@/analysis/search";
import { splitSentences } from "@/analysis/sentences";
import { withoutCitations } from "./citations";

/** A sentence this close in meaning to a passage counts as backed by it. */
export const BACKED_FROM = 0.5;

export interface Support {
  sentences: number;
  backed: number;
  /** The sentences that sit close to no passage, for the reader to check. */
  unbacked: string[];
}

/**
 * Counts how many sentences of an answer sit close in meaning to a passage it was given.
 * It catches answers that wander off the sources. It does not prove an answer is right.
 */
export async function measureSupport(
  answer: string,
  passages: number[][],
  embed: (texts: string[]) => Promise<number[][]>,
): Promise<Support> {
  const sentences = splitSentences(withoutCitations(answer)).filter((text) => /\w/.test(text));
  const vectors = sentences.length > 0 ? await embed(sentences) : [];
  const unbacked = sentences.filter(
    (_, index) => !passages.some((passage) => similarity(vectors[index], passage) >= BACKED_FROM),
  );
  return { sentences: sentences.length, backed: sentences.length - unbacked.length, unbacked };
}

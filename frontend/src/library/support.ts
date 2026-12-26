import { similarity } from "@/analysis/search";
import { splitSentences } from "@/analysis/sentences";

/** A sentence this close in meaning to a passage counts as backed by it. */
export const BACKED_FROM = 0.5;

export interface Support {
  sentences: number;
  backed: number;
}

const CITATION = /\s*\[\d+(?:\s*,\s*\d+)*\]/g;

/**
 * Counts how many sentences of an answer sit close in meaning to a passage it was given.
 * It catches answers that wander off the sources. It does not prove an answer is right.
 */
export async function measureSupport(
  answer: string,
  passages: number[][],
  embed: (texts: string[]) => Promise<number[][]>,
): Promise<Support> {
  const sentences = splitSentences(answer.replace(CITATION, "")).filter((text) => /\w/.test(text));
  if (sentences.length === 0 || passages.length === 0) {
    return { sentences: sentences.length, backed: 0 };
  }
  const vectors = await embed(sentences);
  const backed = vectors.filter((vector) =>
    passages.some((passage) => similarity(vector, passage) >= BACKED_FROM),
  ).length;
  return { sentences: sentences.length, backed };
}

import type { Scores } from "./types";
import { splitWords, withoutToken, type Token } from "./words";

/** Longer texts are still scored, but only this many words are tested one by one. */
export const MAX_WORDS = 60;

export interface WordImpact extends Token {
  /**
   * How far this word moved the text towards positive (above zero) or negative
   * (below zero), as a change in polarity. Null for punctuation, spaces and
   * words past the limit.
   */
  impact: number | null;
  /** The scores of the text with this word taken out. Null whenever impact is. */
  without: Scores | null;
}

type Classify = (texts: string[], signal?: AbortSignal) => Promise<Scores[]>;

export function polarity(scores: Scores): number {
  return scores.positive - scores.negative;
}

/**
 * Measures each word by removing it and scoring the text again. The model is
 * treated as a black box, so this shows what changed the score rather than
 * claiming to read the model's reasoning.
 */
export async function measureWordImpact(
  text: string,
  scores: Scores,
  classify: Classify,
  signal?: AbortSignal,
): Promise<WordImpact[]> {
  const tokens = splitWords(text);
  const tested = tokens
    .map((token, index) => (token.isWord ? index : -1))
    .filter((index) => index >= 0)
    .slice(0, MAX_WORDS);
  if (tested.length < 2) {
    return tokens.map((token) => ({ ...token, impact: null, without: null }));
  }

  const rescored = await classify(
    tested.map((index) => withoutToken(tokens, index)),
    signal,
  );
  const withoutWord = new Map(tested.map((index, position) => [index, rescored[position]]));
  return tokens.map((token, index) => {
    const without = withoutWord.get(index) ?? null;
    const impact = without ? polarity(scores) - polarity(without) : null;
    return { ...token, impact, without };
  });
}

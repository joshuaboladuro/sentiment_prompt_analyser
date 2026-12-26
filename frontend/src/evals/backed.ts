import { checkableSentences } from "@/library/support";

/** A stretch of an answer that a person marked as not coming from the passages. */
export interface Span {
  start: number;
  end: number;
}

export interface MarkedSentence {
  text: string;
  /** Whether a person marked any part of the sentence. */
  madeUp: boolean;
}

export interface FlagScore {
  /** The share of made up sentences that were flagged. */
  caught: number;
  /** The share of sound sentences that were flagged. */
  falseAlarms: number;
  /** The share of flagged sentences that were made up. */
  rightWhenFlagged: number;
}

const FIGURES_KEPT = 10_000;
const rounded = (value: number) => Math.round(value * FIGURES_KEPT) / FIGURES_KEPT;

/** Splits an answer the way the lab does and carries each person's marks over to the sentences. */
export function markSentences(answer: string, spans: Span[]): MarkedSentence[] {
  let from = 0;
  return checkableSentences(answer).map((text) => {
    const start = answer.indexOf(text, from);
    const end = start + text.length;
    from = end;
    return { text, madeUp: spans.some((span) => span.start < end && span.end > start) };
  });
}

/** Sets what a check flagged against what people marked, sentence by sentence. */
export function scoreFlags(results: { madeUp: boolean; flagged: boolean }[]): FlagScore {
  const madeUp = results.filter((result) => result.madeUp);
  const sound = results.filter((result) => !result.madeUp);
  const flagged = results.filter((result) => result.flagged);
  const both = madeUp.filter((result) => result.flagged).length;
  return {
    caught: rounded(both / madeUp.length),
    falseAlarms: rounded((flagged.length - both) / sound.length),
    rightWhenFlagged: rounded(both / flagged.length),
  };
}

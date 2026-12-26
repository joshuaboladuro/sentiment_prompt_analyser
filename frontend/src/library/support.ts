import { splitSentences } from "@/analysis/sentences";
import { STOP_WORDS } from "@/analysis/words";
import { withoutCitations } from "./citations";

/** A sentence counts as backed when at least this share of its words is in one passage. */
export const BACKED_FROM = 0.5;

const MIN_WORD_LENGTH = 3;
/** The number of a list item, which the splitter hands over as a sentence of its own. */
const LIST_NUMBER = /^\d{1,2}[.)]$/;

export interface Support {
  sentences: number;
  backed: number;
  /** The sentences that share few words with every passage, for the reader to check. */
  unbacked: string[];
}

/** The words that carry the meaning. Numbers stay however short, since they are easy to get wrong. */
function tellingWords(text: string): Set<string> {
  const words =
    text
      .toLowerCase()
      .replaceAll("’", "'")
      .match(/[\p{L}\p{N}']+/gu) ?? [];
  return new Set(
    words.filter(
      (word) => /^\d+$/.test(word) || (word.length >= MIN_WORD_LENGTH && !STOP_WORDS.has(word)),
    ),
  );
}

/** The sentences of an answer that say something a passage could back. */
export function checkableSentences(answer: string): string[] {
  return splitSentences(answer).filter(
    (sentence) => !LIST_NUMBER.test(sentence) && tellingWords(sentence).size > 0,
  );
}

/** The largest share of a sentence's words found in any one passage, from 0 to 1. */
export function wordShare(sentence: string, passages: string[]): number {
  const words = [...tellingWords(sentence)];
  const shares = passages.map((passage) => {
    const given = tellingWords(passage);
    return words.filter((word) => given.has(word)).length / words.length;
  });
  return Math.max(0, ...shares);
}

/**
 * Counts how many sentences of an answer share their words with a passage it was given.
 * It catches answers that bring in something new. It does not prove an answer is right.
 */
export function measureSupport(answer: string, passages: string[]): Support {
  const sentences = checkableSentences(withoutCitations(answer));
  const unbacked = sentences.filter((sentence) => wordShare(sentence, passages) < BACKED_FROM);
  return { sentences: sentences.length, backed: sentences.length - unbacked.length, unbacked };
}

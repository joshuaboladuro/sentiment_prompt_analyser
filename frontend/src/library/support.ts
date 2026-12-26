import { splitSentences } from "@/analysis/sentences";
import { STOP_WORDS } from "@/analysis/words";
import { withoutCitations } from "./citations";
import { declines } from "./declines";

/** A sentence counts as backed when at least this share of its words is in the passages. */
export const BACKED_FROM = 0.5;

const MIN_WORD_LENGTH = 3;
/** Words an answer uses to talk about its passages rather than about what they say. */
const SOURCE_WORDS = new Set(
  (
    "passage passages based given provided according mentioned information following answer " +
    "question"
  ).split(" "),
);
/** The number of a list item, which is no claim for a passage to back. */
const LIST_NUMBER = /^\d{1,2}[.)]\s+/;

export interface Support {
  sentences: number;
  backed: number;
  /** The sentences that share few words with the passages, for the reader to check. */
  unbacked: string[];
}

/** Cuts common endings, so that "deliveries" matches "delivery" and "placed" matches "placing". */
function withoutEnding(word: string): string {
  const stem = word.replace(/(?:ies|y)$/, "i").replace(/(?:ing|ed|es|s|e)$/, "");
  return stem.length >= MIN_WORD_LENGTH ? stem : word;
}

const isNumber = (word: string) => /^\d+$/.test(word);

/** The words that carry the meaning. Numbers stay however short, since they are easy to get wrong. */
function tellingWords(text: string): Set<string> {
  const words =
    text
      .toLowerCase()
      .replaceAll("’", "'")
      .match(/[\p{L}\p{N}']+/gu) ?? [];
  return new Set(
    words
      .filter(
        (word) =>
          isNumber(word) ||
          (word.length >= MIN_WORD_LENGTH && !STOP_WORDS.has(word) && !SOURCE_WORDS.has(word)),
      )
      .map(withoutEnding),
  );
}

/** Saying the passages leave something out is no claim, unless the sentence goes on to make one. */
const onlyDeclines = (sentence: string) =>
  declines(sentence) && !/\b(?:but|however|though|although)\b/i.test(sentence);

/** The sentences of an answer that say something a passage could back. */
export function checkableSentences(answer: string): string[] {
  return splitSentences(answer)
    .map((sentence) => sentence.replace(LIST_NUMBER, ""))
    .filter((sentence) => tellingWords(sentence).size > 0 && !onlyDeclines(sentence));
}

/**
 * The share of a sentence's words found in the passages, from 0 to 1. One sentence may draw on
 * several. It is 0 when the sentence gives a number they do not, however well the rest fits.
 */
export function wordShare(sentence: string, passages: string[]): number {
  const words = [...tellingWords(sentence)];
  const given = tellingWords(passages.join(" "));
  const shared = words.filter((word) => given.has(word));
  if (words.filter(isNumber).length > shared.filter(isNumber).length) return 0;
  return shared.length / words.length;
}

/**
 * Counts how many sentences of an answer share their words with the passages it was given.
 * It catches answers that bring in something new. It does not prove an answer is right.
 */
export function measureSupport(answer: string, passages: string[]): Support {
  const sentences = checkableSentences(withoutCitations(answer));
  const unbacked = sentences.filter((sentence) => wordShare(sentence, passages) < BACKED_FROM);
  return { sentences: sentences.length, backed: sentences.length - unbacked.length, unbacked };
}

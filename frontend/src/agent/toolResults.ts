import type { MemoryHit, PassageHit } from "@/library/store";
import type { BatchSummary } from "@/analysis/batch";
import { FOLLOWS_FROM } from "@/analysis/claim";
import { describeChange } from "@/analysis/compare";
import { strongestEmotions, type Emotion } from "@/analysis/emotions";
import type { GroupReading } from "@/analysis/labels";
import { looksForeign } from "@/analysis/language";
import { describeNegation } from "@/analysis/negation";
import { formatPoints, formatTenths, toTenths } from "@/analysis/percent";
import type { SearchHit } from "@/analysis/search";
import { MIN_THEME_SIZE } from "@/analysis/themes";
import { LABELS, type Scores, type SentimentResult } from "@/analysis/types";
import type { WordImpact } from "@/analysis/wordImpact";
import { MAX_TEXT_LENGTH } from "./limits";

// Tool results are plain sentences rather than JSON, so the model and the
// visitor read exactly the same thing.

const EMOTIONS_SHOWN = 5;
const LABELS_SHOWN = 3;
const WORDS_SHOWN = 8;
const QUOTE_LENGTH = 120;

/** The app looks for this in a comparison to warn the visitor as well as the model. */
export const LOST_POINT = "the second version may no longer say what the first one does";

export function quote(text: string): string {
  const clipped = text.length > QUOTE_LENGTH ? `${text.slice(0, QUOTE_LENGTH - 3)}...` : text;
  return `"${clipped}"`;
}

function percent(share: number): string {
  return `${(share * 100).toFixed(1)}%`;
}

export function describeScores(scores: Scores): string {
  const tenths = toTenths(scores);
  return LABELS.map((label) => `${label} ${formatTenths(tenths[label])}`).join(", ");
}

/** The scores of one text, with a warning when they are for a language the model never learned. */
export function describeResult({ text, scores }: SentimentResult): string {
  return [describeScores(scores), ...languageWarning(text)].join("\n");
}

function languageWarning(...texts: string[]): string[] {
  return texts.some(looksForeign)
    ? ["This may not be in English, where these scores are close to a guess."]
    : [];
}

/** Two versions of a text scored alike, so the change between them is measured in one step. */
export function describeComparison(
  before: SentimentResult,
  after: SentimentResult,
  { closeness, samePoint }: { closeness: number; samePoint: number },
): string {
  const negation = describeNegation(before.text, after.text);
  return [
    `Before: ${describeScores(before.scores)}`,
    `After: ${describeScores(after.scores)}`,
    describeChange(before.scores, after.scores),
    `Close in meaning: ${closeness.toFixed(3)}, where 1.000 is as close as two texts get.`,
    `Same point: ${percent(samePoint)}${samePoint < FOLLOWS_FROM ? `, so ${LOST_POINT}` : ""}.`,
    ...(negation ? [negation] : []),
    ...languageWarning(before.text, after.text),
  ].join("\n");
}

export function describeEmotions(emotions: Emotion[]): string {
  const strongest = strongestEmotions(emotions, EMOTIONS_SHOWN)
    .map(({ label, score, detected }) => `${label} ${percent(score)}${detected ? " (clear)" : ""}`)
    .join(", ");
  return `${strongest}. Each emotion is scored on its own, so these do not total 100%.`;
}

export function describeLabels(readings: GroupReading[]): string {
  return readings
    .map(({ name, ranked }) => {
      const top = ranked.slice(0, LABELS_SHOWN);
      return `${name}: ${top.map(({ label, tenths }) => `${label} ${formatTenths(tenths)}`).join(", ")}`;
    })
    .join("\n");
}

export function describeSentences(sentences: SentimentResult[]): string {
  return sentences
    .map(({ text, scores }, index) => `${index + 1}. ${quote(text)} ${describeScores(scores)}`)
    .join("\n");
}

export function describeWordImpact(words: WordImpact[]): string {
  const measured = words
    .filter((word): word is WordImpact & { impact: number } => word.impact !== null)
    .sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact))
    .slice(0, WORDS_SHOWN);
  if (measured.length === 0) return "The text is too short to measure word by word.";

  const moves = measured.map(({ text, impact }) => `"${text}" ${formatPoints(impact)}`).join(", ");
  return `Points each word moves the text towards positive (+) or negative (\u2212), largest first: ${moves}`;
}

/** How many loaded messages are close to a query, and how those ones read. */
export function describeMatches(split: BatchSummary, searched: number, minimum: number): string {
  const count = `${split.total} of the ${searched} loaded messages are at ${minimum.toFixed(2)} similarity or closer`;
  if (split.total === 0) return `${count}, so the ones below are only loosely related.`;
  return `${count}. By top label those read ${describeScores(split.shares)}.`;
}

export function describeHits(hits: SearchHit[]): string {
  const lines = hits.map(({ text, similarity }) => `${similarity.toFixed(3)} ${quote(text)}`);
  return ["Closest messages, with cosine similarity:", ...lines].join("\n");
}

export interface ThemeSummary {
  words: string[];
  size: number;
  typical: string;
  /** The share of the theme's messages with each top label. */
  shares: Scores;
}

export function describeThemes(themes: ThemeSummary[], messageCount: number): string {
  if (themes.length === 0) {
    return `No themes found among the ${messageCount} loaded messages. A theme needs at least ${MIN_THEME_SIZE} messages that mean similar things.`;
  }
  const lines = themes.map(({ words, size, typical, shares }, index) => {
    const name = words.length > 0 ? words.join(", ") : "similar messages";
    return `${index + 1}. ${name}: ${size} messages, ${describeScores(shares)} by top label. Typical: ${quote(typical)}`;
  });
  return [`Largest themes among the ${messageCount} loaded messages:`, ...lines].join("\n");
}

export function describePassages(hits: PassageHit[]): string {
  if (hits.length === 0) {
    return "The library is empty. The visitor can add text to it in the Model lab tab.";
  }
  const lines = hits.map(
    ({ text, source, similarity }) => `${similarity.toFixed(3)} ${quote(text)} (from ${source})`,
  );
  return ["Best matching passages in the library, with cosine similarity:", ...lines].join("\n");
}

export function describeMemories(hits: MemoryHit[]): string {
  if (hits.length === 0) return "Nothing kept from earlier is about that.";
  const lines = hits.map(({ question, answer }) => `${quote(question)} was answered: ${answer}`);
  return ["Answers the visitor kept earlier:", ...lines].join("\n");
}

/** The route refuses a tool result longer than its text limit, so long ones are cut short. */
export function fitResult(result: string): string {
  return result.length > MAX_TEXT_LENGTH ? `${result.slice(0, MAX_TEXT_LENGTH - 3)}...` : result;
}

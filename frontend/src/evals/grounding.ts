import { declines } from "@/library/declines";
import { rounded } from "./rounded";

/** What an answer did with its question. */
export type Outcome = "right" | "declined" | "other";

/**
 * Whether the passages answer a question, only look as if they do, or are about something else.
 */
export type Kind = "answerable" | "tricky" | "elsewhere";

export interface Judged {
  kind: Kind;
  outcome: Outcome;
}

/** The share of one kind of question that ended each way. */
export interface OutcomeShares extends Record<Outcome, number> {
  questions: number;
}

/** Only the words and numbers, so that "the U.S." and "US" are the same answer. */
const bare = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/\b(?:a|an|the)\b/g, " ")
    .replace(/[.,'’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()} `;

/** An answer that gives what people gave is right, even if it adds what the passages leave out. */
export function judge(answer: string, accepted: string[]): Outcome {
  if (accepted.some((text) => bare(answer).includes(bare(text)))) return "right";
  return declines(answer) ? "declined" : "other";
}

function shareOutcomes(judged: Judged[], wanted: Kind): OutcomeShares {
  const outcomes = judged.filter(({ kind }) => kind === wanted).map(({ outcome }) => outcome);
  const share = (outcome: Outcome) =>
    rounded(outcomes.filter((other) => other === outcome).length / outcomes.length);
  return {
    questions: outcomes.length,
    right: share("right"),
    declined: share("declined"),
    other: share("other"),
  };
}

export function scoreGrounding(judged: Judged[]): Record<Kind, OutcomeShares> {
  return {
    answerable: shareOutcomes(judged, "answerable"),
    tricky: shareOutcomes(judged, "tricky"),
    elsewhere: shareOutcomes(judged, "elsewhere"),
  };
}

import { splitWords } from "@/analysis/words";
import { LOST_POINT } from "./toolResults";

interface Step {
  name: string;
  input: Record<string, unknown>;
}

interface Comparison extends Record<string, unknown> {
  before: string;
  after: string;
}

const QUOTED = /["\u201c]([^"\u201c\u201d]+)["\u201d]/g;

const wordsOf = (text: string) =>
  splitWords(text.toLowerCase().replaceAll("’", "'"))
    .filter(({ isWord }) => isWord)
    .map((token) => token.text)
    .join(" ");

/** Whether an answer gives the text word for word, whatever its quote marks and styling. */
export function givesText(answer: string, text: string): boolean {
  return ` ${wordsOf(answer)} `.includes(` ${wordsOf(text)} `);
}

/** The rewrites a model wrote and measured, leaving out wordings that came from the visitor. */
function measuredRewrites(prompt: string, steps: Step[]): Comparison[] {
  return steps
    .filter(({ name }) => name === "compare")
    .map(({ input }) => input)
    .filter((input): input is Comparison =>
      [input.before, input.after].every((text) => typeof text === "string"),
    )
    .filter(({ after }) => !givesText(prompt, after));
}

/**
 * The rewrite a model measured last, when its answer gives none of the ones it measured.
 * A small model often words it afresh in the answer and quotes the scores of the version before.
 */
export function swappedRewrite(prompt: string, steps: Step[], answer: string): Comparison | null {
  const rewrites = measuredRewrites(prompt, steps);
  const given = rewrites.some(({ after }) => givesText(answer, after));
  return given ? null : (rewrites.at(-1) ?? null);
}

/** The comparison still to make when an answer quotes a rewrite that no step measured. */
export function comparisonToMake(prompt: string, steps: Step[], answer: string): Comparison | null {
  const swapped = swappedRewrite(prompt, steps, answer);
  if (!swapped) return null;
  const [after] = Array.from(answer.matchAll(QUOTED), ([, text]) => text.trim())
    .filter((text) => text && !givesText(prompt, text))
    .sort((a, b) => b.length - a.length);
  return after ? { before: swapped.before, after } : null;
}

/** Whether the rewrite an answer gives was found to say something else than the original. */
export function losesPoint(
  prompt: string,
  steps: (Step & { output: string | null })[],
  answer: string,
): boolean {
  const compared = steps.filter((step) => measuredRewrites(prompt, [step]).length > 0);
  const given = compared.findLast(({ input }) => givesText(answer, String(input.after)));
  return Boolean((given ?? compared.at(-1))?.output?.includes(LOST_POINT));
}

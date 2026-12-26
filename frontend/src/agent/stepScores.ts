import { LABELS, type Scores } from "@/analysis/types";

const PERCENT = String.raw`(\d+\.\d)%`;
const SCORE_LINE = new RegExp(
  `^(?:(Before|After): )?${LABELS.map((label) => `${label} ${PERCENT}`).join(", ")}$`,
);

export interface StepScores {
  /** Which version was scored, or null when there was only one. */
  version: string | null;
  scores: Scores;
}

/**
 * Reads the scores back out of a tool result, so they can be drawn. The text
 * stays the only record of a step, which is what the model was given too.
 */
export function stepScores(output: string): StepScores[] {
  return output.split("\n").flatMap((line) => {
    const match = SCORE_LINE.exec(line);
    if (!match) return [];
    const [, version, ...percents] = match;
    const scores = Object.fromEntries(
      LABELS.map((label, index) => [label, Number(percents[index]) / 100]),
    ) as Scores;
    return [{ version: version ?? null, scores }];
  });
}

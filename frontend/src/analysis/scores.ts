import type { Label, Scores } from "./types";

export interface LabelScore {
  label: string;
  score: number;
}

/** Turns the classifier's list of label and score pairs into one score per label. */
export function toScores(output: LabelScore[]): Scores {
  const scores: Scores = { positive: 0, neutral: 0, negative: 0 };
  for (const { label, score } of output) {
    if (!(label in scores)) throw new Error(`Unexpected label from the model: ${label}`);
    scores[label as Label] = score;
  }
  return scores;
}

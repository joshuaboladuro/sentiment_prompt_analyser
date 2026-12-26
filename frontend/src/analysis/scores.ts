import { LABELS, type Label, type Scores } from "./types";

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

/**
 * Evens out scores from a model that is too sure of itself. This is temperature scaling:
 * raising each probability to 1/t and sharing out again equals dividing the logits by t.
 */
export function calibrate(scores: Scores, temperature: number): Scores {
  const softened = LABELS.map((label) => scores[label] ** (1 / temperature));
  const total = softened.reduce((sum, value) => sum + value);
  const [positive, neutral, negative] = softened.map((value) => value / total);
  return { positive, neutral, negative };
}

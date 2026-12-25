export const LABELS = ["positive", "neutral", "negative"] as const;

export type Label = (typeof LABELS)[number];

/** Model probability for each label, between 0 and 1 and adding up to 1. */
export type Scores = Record<Label, number>;

export interface SentimentResult {
  text: string;
  scores: Scores;
}

export interface Analysis {
  overall: SentimentResult;
  /** One result per sentence, or empty when the text is a single sentence. */
  sentences: SentimentResult[];
}

export function topLabel(scores: Scores): Label {
  return LABELS.reduce((best, label) => (scores[label] > scores[best] ? label : best));
}

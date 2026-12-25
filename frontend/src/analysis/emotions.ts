/** Weights of 28 independent logistic regressions over a sentence embedding. */
export interface EmotionHead {
  labels: string[];
  /** Score at which the model card counts each label as present. */
  thresholds: number[];
  biases: number[];
  weights: number[][];
}

export interface Emotion {
  label: string;
  /** Between 0 and 1. Each emotion is scored on its own, so they do not add up to 1. */
  score: number;
  /** Whether the score reaches the threshold tuned for this label. */
  detected: boolean;
}

/** The head's label for text with no emotion in it. */
export const NO_EMOTION = "neutral";

function sigmoid(value: number): number {
  return 1 / (1 + Math.exp(-value));
}

export function scoreEmotions(embedding: number[], head: EmotionHead): Emotion[] {
  return head.labels.map((label, index) => {
    const weights = head.weights[index];
    const logit = embedding.reduce(
      (sum, value, position) => sum + value * weights[position],
      head.biases[index],
    );
    const score = sigmoid(logit);
    return { label, score, detected: score >= head.thresholds[index] };
  });
}

/** The highest scoring emotions, strongest first, leaving out the "no emotion" label. */
export function strongestEmotions(emotions: Emotion[], count: number): Emotion[] {
  return emotions
    .filter((emotion) => emotion.label !== NO_EMOTION)
    .sort((a, b) => b.score - a.score)
    .slice(0, count);
}

/** The strongest emotion the model counts as present, or null when there is none. */
export function clearestEmotion(emotions: Emotion[]): Emotion | null {
  return strongestEmotions(emotions, emotions.length).find((emotion) => emotion.detected) ?? null;
}

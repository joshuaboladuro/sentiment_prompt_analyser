import { clearestEmotion, NO_EMOTION, type Emotion } from "@/analysis/emotions";
import { rounded } from "./rounded";

export interface JudgedText {
  /** What the app's model makes of the text. */
  emotions: Emotion[];
  /** The labels people gave it. */
  chosen: string[];
}

export interface Agreement {
  /** How many texts the page would name this emotion for. */
  named: number;
  /** The share of those texts that people gave the same label. */
  agreed: number;
}

/** An emotion named fewer times than this in the test says too little to quote. */
export const ENOUGH_NAMED = 50;

/** The balance of finding a label and being right about it, averaged over every label. */
export function macroF1(texts: JudgedText[], labels: string[]): number {
  const scores = labels.map((label) => {
    const found = ({ emotions }: JudgedText) =>
      emotions.some((emotion) => emotion.label === label && emotion.detected);
    const given = texts.filter(({ chosen }) => chosen.includes(label));
    const total = given.length + texts.filter(found).length;
    return total === 0 ? 0 : (2 * given.filter(found).length) / total;
  });
  return rounded(scores.reduce((sum, score) => sum + score, 0) / labels.length);
}

/** How often people agreed with the one emotion the page would name for a text. */
export function scoreNamed(texts: JudgedText[], labels: string[]) {
  const named = texts.flatMap(({ emotions, chosen }) => {
    const clearest = clearestEmotion(emotions);
    return clearest ? [{ label: clearest.label, chosen }] : [];
  });
  const agreement = (some: typeof named): Agreement => ({
    named: some.length,
    agreed: rounded(
      some.filter(({ label, chosen }) => chosen.includes(label)).length / some.length,
    ),
  });

  return {
    all: agreement(named),
    /** Of the texts people saw an emotion in, the share given one they had picked. */
    found: rounded(
      named.filter(({ label, chosen }) => chosen.includes(label)).length /
        texts.filter(({ chosen }) => chosen.some((label) => label !== NO_EMOTION)).length,
    ),
    byEmotion: labels
      .map((label) => ({ label, ...agreement(named.filter((text) => text.label === label)) }))
      .filter((emotion) => emotion.named > 0)
      .sort((a, b) => b.agreed - a.agreed),
  };
}

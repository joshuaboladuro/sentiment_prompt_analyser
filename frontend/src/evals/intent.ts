import { rounded } from "./rounded";

/** Texts that people gave one intent, and the labels of the app that count as the same. */
export interface IntentSet {
  intent: string;
  accepted: string[];
  texts: string[];
}

/** How the app labelled the texts of one set. */
export function scoreIntent({ intent, accepted }: Omit<IntentSet, "texts">, picked: string[]) {
  const share = (label: string) =>
    rounded(picked.filter((pick) => pick === label).length / picked.length);
  const readAs = [...new Set(picked)]
    .map((label) => ({ label, share: share(label) }))
    .sort((a, b) => b.share - a.share);
  return {
    intent,
    texts: picked.length,
    right: rounded(picked.filter((pick) => accepted.includes(pick)).length / picked.length),
    /** The label it gave most often among the ones that do not count as right. */
    mistakenFor: readAs.find(({ label }) => !accepted.includes(label)) ?? null,
  };
}

/** The average over the intents, so a large set does not count for more than a small one. */
export function averageRight(scores: { right: number }[]): number {
  return rounded(scores.reduce((sum, { right }) => sum + right, 0) / scores.length);
}

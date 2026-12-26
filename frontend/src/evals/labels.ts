import { rounded } from "./rounded";

/** Texts that people sorted the same way, and the labels of the app that count as the same. */
export interface LabelledSet {
  name: string;
  accepted: string[];
  texts: string[];
}

/** How the app labelled the texts of one set. */
export function scoreSet({ name, accepted }: Omit<LabelledSet, "texts">, picked: string[]) {
  const share = (label: string) =>
    rounded(picked.filter((pick) => pick === label).length / picked.length);
  const readAs = [...new Set(picked)]
    .map((label) => ({ label, share: share(label) }))
    .sort((a, b) => b.share - a.share);
  return {
    name,
    texts: picked.length,
    right: rounded(picked.filter((pick) => accepted.includes(pick)).length / picked.length),
    /** The label it gave most often among the ones that do not count as right. */
    mistakenFor: readAs.find(({ label }) => !accepted.includes(label)) ?? null,
  };
}

/** The average over the sets, so a large one does not count for more than a small one. */
export function averageRight(scores: { right: number }[]): number {
  return rounded(scores.reduce((sum, { right }) => sum + right, 0) / scores.length);
}

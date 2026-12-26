export const CUTOFFS = [1, 3, 5] as const;
/** How far down the list a right passage still counts towards the mean reciprocal rank. */
export const DEEPEST = 10;

export interface RetrievalScore {
  /** The share of questions with a right passage in the first 1, 3 and 5, in the order of CUTOFFS. */
  recall: number[];
  meanReciprocalRank: number;
}

const FIGURES_KEPT = 10_000;
const rounded = (value: number) => Math.round(value * FIGURES_KEPT) / FIGURES_KEPT;

/** Where the first right passage came, counting from 1, or null when none of the results was right. */
export function firstRight(results: string[], right: ReadonlySet<string>): number | null {
  const index = results.slice(0, DEEPEST).findIndex((result) => right.has(result));
  return index === -1 ? null : index + 1;
}

export function scoreRanks(ranks: (number | null)[]): RetrievalScore {
  const share = (cutoff: number) =>
    rounded(ranks.filter((rank) => rank !== null && rank <= cutoff).length / ranks.length);
  return {
    recall: CUTOFFS.map(share),
    meanReciprocalRank: rounded(
      ranks.reduce<number>((sum, rank) => sum + (rank === null ? 0 : 1 / rank), 0) / ranks.length,
    ),
  };
}

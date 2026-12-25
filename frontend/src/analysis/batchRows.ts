import type { BatchResult } from "./batch";
import { topLabel, type Label } from "./types";

export type LabelFilter = Label | "all";

/**
 * The positions of the results to list: only those whose top label passes the filter, with the
 * highest score for the chosen label first. With no label to sort by they keep the order they
 * were given in.
 */
export function rowOrder(
  results: BatchResult[],
  filter: LabelFilter,
  sortBy: Label | null,
): number[] {
  const positions = results
    .map((_, position) => position)
    .filter((position) => filter === "all" || topLabel(results[position].scores) === filter);
  if (!sortBy) return positions;
  return positions.sort((a, b) => results[b].scores[sortBy] - results[a].scores[sortBy]);
}

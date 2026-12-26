import { summarise, type BatchSummary } from "./batch";
import { formatTenths, toTenths } from "./percent";
import type { SentimentResult } from "./types";

const MOST_GROUPS = 20;

/** A CSV column that sorts the messages into groups, such as their product or region. */
export interface GroupColumn {
  column: string;
  /** The group of each message, in the same order, empty where the cell was blank. */
  values: string[];
}

export interface Group {
  name: string;
  summary: BatchSummary;
}

export interface Breakdown {
  column: string;
  /** Largest negative share first, the bigger group on a tie. */
  groups: Group[];
  /** Messages left out because their cell was blank. */
  blank: number;
}

/** An id or a free text column has almost as many values as rows, so it would not group anything. */
export function sortsIntoGroups({ column, values }: GroupColumn): boolean {
  const filled = values.filter(Boolean);
  const distinct = new Set(filled).size;
  return column !== "" && distinct >= 2 && distinct <= MOST_GROUPS && distinct <= filled.length / 2;
}

/** Splits the results by a column holding one value for each of them, in the same order. */
export function breakDown(results: SentimentResult[], { column, values }: GroupColumn): Breakdown {
  const members = new Map<string, SentimentResult[]>();
  results.forEach((result, position) => {
    const name = values[position];
    if (!name) return;
    const group = members.get(name);
    if (group) group.push(result);
    else members.set(name, [result]);
  });
  const groups = [...members]
    .map(([name, group]) => ({ name, summary: summarise(group) }))
    .sort(
      (a, b) =>
        b.summary.shares.negative - a.summary.shares.negative || b.summary.total - a.summary.total,
    );
  const grouped = groups.reduce((sum, { summary }) => sum + summary.total, 0);
  return { column, groups, blank: results.length - grouped };
}

/** One sentence naming the group with the largest negative share, or null when no single one leads. */
export function worstGroupLine([worst, next]: Group[]): string | null {
  if (!worst || worst.summary.shares.negative === (next?.summary.shares.negative ?? 0)) return null;
  const { counts, total, shares } = worst.summary;
  return `The largest negative share was in ${worst.name}: ${counts.negative} of ${total} (${formatTenths(toTenths(shares).negative)}).`;
}

import { LABELS, type Label, type Scores } from "./types";

const TENTHS_IN_WHOLE = 1000;

/**
 * Converts scores to tenths of a percent that add up to exactly 100.0%.
 * Rounding each score on its own can give 99.9% or 100.1% in total, so the
 * leftover tenths go to the scores that lost the most when rounded down.
 */
export function toTenths(scores: Scores): Record<Label, number> {
  const total = LABELS.reduce((sum, label) => sum + scores[label], 0);
  const exact = LABELS.map((label) => (scores[label] / total) * TENTHS_IN_WHOLE);
  const tenths = exact.map(Math.floor);

  const leftover = TENTHS_IN_WHOLE - tenths.reduce((sum, value) => sum + value, 0);
  const byLostFraction = LABELS.map((_, index) => index).sort(
    (a, b) => exact[b] - tenths[b] - (exact[a] - tenths[a]),
  );
  for (const index of byLostFraction.slice(0, leftover)) {
    tenths[index] += 1;
  }

  return Object.fromEntries(LABELS.map((label, index) => [label, tenths[index]])) as Record<
    Label,
    number
  >;
}

export function formatTenths(tenths: number): string {
  return `${(tenths / 10).toFixed(1)}%`;
}

/** Formats a change in score as signed percentage points, for example "+12.3". */
export function formatPoints(change: number): string {
  const points = (Math.abs(change) * 100).toFixed(1);
  if (points === "0.0") return points;
  return `${change < 0 ? "\u2212" : "+"}${points}`;
}

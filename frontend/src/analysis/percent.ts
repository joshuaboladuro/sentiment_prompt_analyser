import { LABELS, type Label, type Scores } from "./types";

const TENTHS_IN_WHOLE = 1000;

/**
 * Converts shares of a whole to tenths of a percent that add up to exactly 100.0%.
 * Rounding each share on its own can give 99.9% or 100.1% in total, so the
 * leftover tenths go to the shares that lost the most when rounded down. In a
 * tie the largest share comes first, so 4 of 6 reads 66.7% and not 66.6%.
 */
export function shareTenths(shares: number[]): number[] {
  const total = shares.reduce((sum, share) => sum + share, 0);
  const exact = shares.map((share) => (share / total) * TENTHS_IN_WHOLE);
  const tenths = exact.map(Math.floor);

  const leftover = TENTHS_IN_WHOLE - tenths.reduce((sum, value) => sum + value, 0);
  // Rounded, because equal fractions come out of the division a hair apart.
  const lost = exact.map((value, index) => Number((value - tenths[index]).toFixed(6)));
  const byLostFraction = shares
    .map((_, index) => index)
    .sort((a, b) => lost[b] - lost[a] || exact[b] - exact[a]);
  for (const index of byLostFraction.slice(0, leftover)) {
    tenths[index] += 1;
  }
  return tenths;
}

export function toTenths(scores: Scores): Record<Label, number> {
  const tenths = shareTenths(LABELS.map((label) => scores[label]));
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

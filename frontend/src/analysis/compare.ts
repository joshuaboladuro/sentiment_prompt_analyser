import { toTenths } from "./percent";
import { LABELS, topLabel, type Label, type Scores } from "./types";

export interface LabelChange {
  label: Label;
  beforeTenths: number;
  afterTenths: number;
  /** After minus before, in tenths of a percentage point. */
  changeTenths: number;
}

/**
 * Works from the rounded figures shown on screen, so each change is exactly
 * the gap between the two percentages the visitor can see.
 */
export function compareScores(before: Scores, after: Scores): LabelChange[] {
  const beforeTenths = toTenths(before);
  const afterTenths = toTenths(after);
  return LABELS.map((label) => ({
    label,
    beforeTenths: beforeTenths[label],
    afterTenths: afterTenths[label],
    changeTenths: afterTenths[label] - beforeTenths[label],
  }));
}

function points(tenths: number): string {
  return (Math.abs(tenths) / 10).toFixed(1);
}

/**
 * One sentence on how the second version reads against the first: the label
 * that gained the most and the label that lost the most. The three changes
 * cancel out, so when anything moved there is always one of each.
 */
export function describeChange(before: Scores, after: Scores): string {
  const changes = compareScores(before, after);
  const gained = changes.reduce((most, change) =>
    change.changeTenths > most.changeTenths ? change : most,
  );
  const lost = changes.reduce((most, change) =>
    change.changeTenths < most.changeTenths ? change : most,
  );
  if (gained.changeTenths === 0) return "The second version scores the same as the first.";

  const from = topLabel(before);
  const to = topLabel(after);
  const flip = from === to ? "" : `, which moves it from ${from} to ${to}`;
  return (
    `The second version reads ${points(gained.changeTenths)} points more ${gained.label} ` +
    `and ${points(lost.changeTenths)} points less ${lost.label}${flip}.`
  );
}

import { toTenths } from "./percent";
import { LABELS, type Label, type Scores } from "./types";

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

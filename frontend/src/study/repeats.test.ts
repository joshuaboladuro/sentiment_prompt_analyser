import { expect, test } from "vitest";
import { scoreRepeats } from "./repeats";

test("scores every run and counts the questions whose letter moved", () => {
  expect(scoreRepeats(["ABC", "ABB", "AC-"], ["A", "B", "C"])).toEqual({
    right: [3, 2, 1],
    changed: 2,
  });
});

test("finds nothing to report when every run is the same", () => {
  expect(scoreRepeats(["AB", "AB"], ["A", "C"])).toEqual({ right: [1, 1], changed: 0 });
});

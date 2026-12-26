import { expect, test } from "vitest";
import { firstRight, scoreRanks } from "./retrieval";

test("finds where the first right passage came", () => {
  expect(firstRight(["a", "b", "c"], new Set(["c", "b"]))).toBe(2);
  expect(firstRight(["a", "b"], new Set(["z"]))).toBeNull();
  expect(firstRight(["a"], new Set())).toBeNull();
});

test("ignores a right passage below the tenth result", () => {
  const results = Array.from({ length: 11 }, (_, index) => `passage ${index + 1}`);

  expect(firstRight(results, new Set(["passage 10"]))).toBe(10);
  expect(firstRight(results, new Set(["passage 11"]))).toBeNull();
});

test("turns ranks into recall at 1, 3 and 5 and a mean reciprocal rank", () => {
  const { recall, meanReciprocalRank } = scoreRanks([1, 2, 4, null]);

  expect(recall).toEqual([0.25, 0.5, 0.75]);
  expect(meanReciprocalRank).toBe(0.4375);
});

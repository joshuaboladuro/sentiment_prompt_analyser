import { expect, test } from "vitest";
import { shareBelow, summarisePairs, toldApart } from "./claim";

test("telling pairs apart runs from never through guessing to always", () => {
  const pairs = (same: number[], opposite: number[]) => [
    ...same.map((score) => ({ score, same: true })),
    ...opposite.map((score) => ({ score, same: false })),
  ];

  expect(toldApart(pairs([0.8, 0.9], [0.1, 0.2]))).toBe(1);
  expect(toldApart(pairs([0.1], [0.2, 0.3]))).toBe(0);
  expect(toldApart(pairs([0.5, 0.5], [0.5]))).toBe(0.5);
  expect(toldApart(pairs([0.4, 0.9], [0.5, 0.1]))).toBe(0.75);
});

test("a summary averages the same pairs and the opposite pairs apart", () => {
  const summary = summarisePairs([
    { score: 0.8, same: true },
    { score: 0.6, same: true },
    { score: 0.9, same: false },
  ]);

  expect(summary).toEqual({ toldApart: 0, averageWhenSame: 0.7, averageWhenOpposite: 0.9 });
});

test("a score on the line is not below it", () => {
  expect(shareBelow([0.2, 0.5, 0.7, 0.9], 0.5)).toBe(0.25);
});

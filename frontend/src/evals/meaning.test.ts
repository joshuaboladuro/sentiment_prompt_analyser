import { expect, test } from "vitest";
import { rankCorrelation, ratingByCloseness, scorePairs, type RatedPair } from "./meaning";

const rated = (closeness: number, rating: number): RatedPair => ({ closeness, rating });

test("compares the order of the pairs, not the size of the figures", () => {
  expect(rankCorrelation([rated(0.1, 0), rated(0.2, 1), rated(0.9, 5)])).toBe(1);
  expect(rankCorrelation([rated(0.1, 5), rated(0.2, 1), rated(0.9, 0)])).toBe(-1);
});

test("gives equal ratings the same place", () => {
  expect(rankCorrelation([rated(0.1, 1), rated(0.2, 1), rated(0.9, 5)])).toBe(0.866);
});

test("averages the ratings within each band of closeness", () => {
  const bands = ratingByCloseness([
    rated(0.95, 5),
    rated(0.8, 4),
    rated(0.7, 3),
    rated(0.4, 2),
    rated(-0.1, 0),
  ]);

  expect(bands).toEqual([
    { from: 0.8, pairs: 2, rating: 4.5 },
    { from: 0.6, pairs: 1, rating: 3 },
    { from: 0.4, pairs: 1, rating: 2 },
    { from: -1, pairs: 1, rating: 0 },
  ]);
});

test("counts the pairs that look close and the ones the note shows for", () => {
  const score = scorePairs([
    { first: "It works.", second: "It does not work.", closeness: 0.85 },
    { first: "It is hot.", second: "It is cold.", closeness: 0.7 },
  ]);

  expect(score).toEqual({ pairs: 2, looksClose: 0.5, noted: 0.5 });
});

import { expect, test } from "vitest";
import type { BatchResult } from "./batch";
import { rowOrder } from "./batchRows";

function result(positive: number, negative: number): BatchResult {
  return {
    text: "",
    scores: { positive, neutral: 1 - positive - negative, negative },
    emotion: null,
  };
}

const RESULTS = [result(0.6, 0.1), result(0.1, 0.8), result(0.9, 0.05), result(0.2, 0.2)];

test("keeps every message in the order given by default", () => {
  expect(rowOrder(RESULTS, "all", null)).toEqual([0, 1, 2, 3]);
});

test("keeps only the messages whose top label matches the filter", () => {
  expect(rowOrder(RESULTS, "positive", null)).toEqual([0, 2]);
  expect(rowOrder(RESULTS, "neutral", null)).toEqual([3]);
});

test("puts the highest score for the chosen label first", () => {
  expect(rowOrder(RESULTS, "all", "negative")).toEqual([1, 3, 0, 2]);
});

test("sorts inside a filter", () => {
  expect(rowOrder(RESULTS, "positive", "positive")).toEqual([2, 0]);
});

test("leaves messages with the same score in the order given", () => {
  const tied = [result(0.5, 0.1), result(0.7, 0.1), result(0.5, 0.2)];

  expect(rowOrder(tied, "all", "positive")).toEqual([1, 0, 2]);
});

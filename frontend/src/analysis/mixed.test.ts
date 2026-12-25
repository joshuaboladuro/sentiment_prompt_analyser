import { expect, test } from "vitest";
import { readMixed } from "./mixed";
import type { Scores, SentimentResult } from "./types";

const POSITIVE: Scores = { positive: 0.9, neutral: 0.07, negative: 0.03 };
const NEUTRAL: Scores = { positive: 0.1, neutral: 0.8, negative: 0.1 };
const NEGATIVE: Scores = { positive: 0.02, neutral: 0.08, negative: 0.9 };

function sentences(...scores: Scores[]): SentimentResult[] {
  return scores.map((each, index) => ({ text: `Sentence ${index + 1}.`, scores: each }));
}

test("counts each side when a message has positive and negative sentences", () => {
  expect(readMixed(sentences(NEGATIVE, POSITIVE, NEUTRAL, NEGATIVE))).toEqual({
    positive: 1,
    negative: 2,
    total: 4,
  });
});

test("is not mixed when every sentence leans the same way", () => {
  expect(readMixed(sentences(POSITIVE, POSITIVE))).toBeNull();
});

test("is not mixed when one side is only set against neutral sentences", () => {
  expect(readMixed(sentences(NEGATIVE, NEUTRAL))).toBeNull();
});

test("is not mixed for a single sentence, which has no breakdown", () => {
  expect(readMixed([])).toBeNull();
});

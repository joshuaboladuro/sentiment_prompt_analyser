import { expect, test } from "vitest";
import type { BatchResult } from "@/analysis/batch";
import { NOTHING_BESIDE } from "@/analysis/beside";
import { describeTotals } from "./describeTotals";
import { stepScores } from "./stepScores";

const NEGATIVE = { positive: 0.1, neutral: 0.2, negative: 0.7 };
const POSITIVE = { positive: 0.8, neutral: 0.15, negative: 0.05 };

const RESULTS: BatchResult[] = [
  {
    text: "It broke.",
    scores: NEGATIVE,
    emotion: { label: "anger", score: 0.7, detected: true },
  },
  { text: "Love it.", scores: POSITIVE, emotion: { label: "love", score: 0.9, detected: true } },
  {
    text: "Broke twice.",
    scores: { positive: 0.02, neutral: 0.08, negative: 0.9 },
    emotion: { label: "anger", score: 0.8, detected: true },
  },
  { text: "Great.", scores: POSITIVE, emotion: null },
];

test("counts the labels and emotions and quotes the strongest messages", () => {
  expect(describeTotals(RESULTS, NOTHING_BESIDE).split("\n")).toEqual([
    "All 4 loaded messages by top label: 2 positive, 0 neutral, 2 negative.",
    "positive 50.0%, neutral 0.0%, negative 50.0%",
    "Most common emotion: anger, in 2. Then love in 1.",
    'Most negative: "Broke twice." 90.0%, "It broke." 70.0%',
    'Most positive: "Love it." 80.0%, "Great." 80.0%',
  ]);
});

test("draws the overall split and not the groups", () => {
  const columns = [{ column: "team", values: ["App", "Shop", "App", "Shop"] }];

  expect(stepScores(describeTotals(RESULTS, { days: null, columns }))).toEqual([
    { version: null, scores: { positive: 0.5, neutral: 0, negative: 0.5 } },
  ]);
});

test("compares the groups and the dates that came with the messages", () => {
  const lines = describeTotals(RESULTS, {
    days: ["2026-10-05", "2026-10-06", "2026-10-05", null],
    columns: [{ column: "team", values: ["App", "Shop", "App", "Shop"] }],
  }).split("\n");

  expect(lines.slice(5)).toEqual([
    "Over time: The largest negative share was in 5 Oct: 2 of 2 (100.0%).",
    "By team, with the number of messages in each, largest negative share first:",
    "App (2): positive 0.0%, neutral 0.0%, negative 100.0%",
    "Shop (2): positive 100.0%, neutral 0.0%, negative 0.0%",
  ]);
});

test("says how many groups it left out", () => {
  const many = Array.from({ length: 16 }, () => RESULTS[0]);
  const values = many.map((_, position) => `Shop ${position % 8}`);

  const text = describeTotals(many, { days: null, columns: [{ column: "shop", values }] });

  expect(text).toMatch(/\nand 2 more\.$/);
  expect(text.match(/^Shop \d \(2\):/gm)).toHaveLength(6);
});

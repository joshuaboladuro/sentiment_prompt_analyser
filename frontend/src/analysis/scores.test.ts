import { expect, test } from "vitest";
import { toScores } from "./scores";

test("collects one score per label whatever order the model returns them in", () => {
  const output = [
    { label: "neutral", score: 0.2 },
    { label: "negative", score: 0.1 },
    { label: "positive", score: 0.7 },
  ];

  expect(toScores(output)).toEqual({ positive: 0.7, neutral: 0.2, negative: 0.1 });
});

test("rejects a label the app does not know", () => {
  expect(() => toScores([{ label: "LABEL_0", score: 1 }])).toThrow("Unexpected label");
});

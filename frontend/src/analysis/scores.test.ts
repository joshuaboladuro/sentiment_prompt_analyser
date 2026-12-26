import { expect, test } from "vitest";
import { calibrate, toScores } from "./scores";
import { topLabel } from "./types";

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

test("calibrating matches dividing the logits by the temperature", () => {
  const softmax = (logits: number[]) => {
    const powers = logits.map(Math.exp);
    const total = powers.reduce((sum, power) => sum + power);
    return powers.map((power) => power / total);
  };
  const logits = [2.4, 0.3, -1.1];
  const [positive, neutral, negative] = softmax(logits);
  const expected = softmax(logits.map((logit) => logit / 1.68));

  const scores = calibrate({ positive, neutral, negative }, 1.68);

  expect(scores.positive).toBeCloseTo(expected[0], 10);
  expect(scores.neutral).toBeCloseTo(expected[1], 10);
  expect(scores.negative).toBeCloseTo(expected[2], 10);
});

test("calibrating lowers the confidence and keeps the label", () => {
  const raw = { positive: 0.02, neutral: 0.05, negative: 0.93 };

  const scores = calibrate(raw, 1.68);

  expect(scores.negative).toBeLessThan(raw.negative);
  expect(topLabel(scores)).toBe("negative");
});

test("calibrating copes with a label the model rules out entirely", () => {
  expect(calibrate({ positive: 1, neutral: 0, negative: 0 }, 1.68)).toEqual({
    positive: 1,
    neutral: 0,
    negative: 0,
  });
});

import { expect, test } from "vitest";
import { emotionLine, inShort, labelLine, sentimentLine } from "./inShort";
import type { GroupReading } from "./labels";

const CLEARLY_NEGATIVE = { positive: 0.02, neutral: 0.08, negative: 0.9 };
const CLOSE_CALL = { positive: 0.393, neutral: 0.327, negative: 0.28 };

function reading(name: string, ...shares: [label: string, tenths: number][]): GroupReading {
  return { name, ranked: shares.map(([label, tenths]) => ({ label, tenths })) };
}

test("states the top label when it leads by ten points or more", () => {
  expect(sentimentLine(CLEARLY_NEGATIVE, false)).toBe("Reads negative at 90.0%.");
});

test("names the runner up when the top label leads by less", () => {
  expect(sentimentLine(CLOSE_CALL, false)).toBe(
    "Leans positive at 39.3%, with neutral close behind at 32.7%.",
  );
});

test("says so when the sentences disagree", () => {
  expect(sentimentLine(CLOSE_CALL, true)).toMatch(/Its sentences pull in opposite directions\.$/);
});

test("names up to two emotions the model counts as present, strongest first", () => {
  const emotions = [
    { label: "joy", score: 0.512, detected: true },
    { label: "neutral", score: 0.9, detected: true },
    { label: "gratitude", score: 0.88, detected: true },
    { label: "relief", score: 0.4, detected: true },
    { label: "anger", score: 0.45, detected: false },
  ];

  expect(emotionLine(emotions)).toBe(
    "The clearest emotions are gratitude at 88.0% and joy at 51.2%.",
  );
});

test("does not name an emotion that is below its threshold", () => {
  expect(emotionLine([{ label: "anger", score: 0.3, detected: false }])).toBe("No clear emotion.");
});

test("gives two labels when neither clearly fits better", () => {
  const line = labelLine([
    reading("Intent", ["praise", 308], ["question", 304], ["request", 152]),
    reading("Topic", ["customer service", 444], ["delivery or shipping", 275]),
    reading("Your labels", ["refund", 900], ["praise", 100]),
  ]);

  expect(line).toBe(
    "Best fit of the labels offered: intent between praise and question, topic customer service.",
  );
});

test("only covers what has been measured so far", () => {
  const measured = { scores: CLEARLY_NEGATIVE, sentencesDisagree: false };
  const labels = [reading("Tone", ["angry", 700], ["urgent", 300])];

  expect(inShort({ ...measured, emotions: null, labels: null })).toEqual([
    "Reads negative at 90.0%.",
  ]);
  expect(inShort({ ...measured, emotions: [], labels })).toEqual([
    "Reads negative at 90.0%.",
    "No clear emotion.",
    "Best fit of the labels offered: tone angry.",
  ]);
});

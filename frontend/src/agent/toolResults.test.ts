import { expect, test } from "vitest";
import { MAX_TEXT_LENGTH } from "./limits";
import {
  describeEmotions,
  describeHits,
  describeLabels,
  describeScores,
  describeSentences,
  describeWordImpact,
  fitResult,
} from "./toolResults";

test("gives all three sentiment shares to one decimal place, totalling 100.0%", () => {
  const described = describeScores({ positive: 1 / 3, neutral: 1 / 3, negative: 1 / 3 });

  expect(described).toBe("positive 33.4%, neutral 33.3%, negative 33.3%");
});

test("lists the strongest emotions and marks the ones the model counts as present", () => {
  const described = describeEmotions([
    { label: "neutral", score: 0.9, detected: true },
    { label: "joy", score: 0.125, detected: false },
    { label: "gratitude", score: 0.88, detected: true },
  ]);

  expect(described).toMatch(/^gratitude 88\.0% \(clear\), joy 12\.5%\./);
});

test("keeps the top three labels of each group", () => {
  const described = describeLabels([
    {
      name: "Intent",
      ranked: [
        { label: "question", tenths: 663 },
        { label: "request", tenths: 201 },
        { label: "praise", tenths: 86 },
        { label: "thank you", tenths: 50 },
      ],
    },
    { name: "Tone", ranked: [{ label: "friendly", tenths: 1000 }] },
  ]);

  expect(described).toBe(
    "Intent: question 66.3%, request 20.1%, praise 8.6%\nTone: friendly 100.0%",
  );
});

test("numbers each sentence with its scores", () => {
  const described = describeSentences([
    { text: "Great food.", scores: { positive: 0.9, neutral: 0.08, negative: 0.02 } },
    { text: "Slow service.", scores: { positive: 0.05, neutral: 0.15, negative: 0.8 } },
  ]);

  expect(described.split("\n")).toEqual([
    '1. "Great food." positive 90.0%, neutral 8.0%, negative 2.0%',
    '2. "Slow service." positive 5.0%, neutral 15.0%, negative 80.0%',
  ]);
});

test("orders words by how far they moved the score and skips punctuation", () => {
  const REST = { positive: 0.2, neutral: 0.5, negative: 0.3 };
  const described = describeWordImpact([
    { text: "The", isWord: true, impact: 0.01, without: REST },
    { text: " ", isWord: false, impact: null, without: null },
    { text: "update", isWord: true, impact: 0.05, without: REST },
    { text: "broke", isWord: true, impact: -0.234, without: REST },
  ]);

  expect(described).toMatch(/largest first: "broke" \u221223\.4, "update" \+5\.0, "The" \+1\.0$/);
});

test("says so when no word could be measured", () => {
  expect(describeWordImpact([{ text: "Hi", isWord: true, impact: null, without: null }])).toBe(
    "The text is too short to measure word by word.",
  );
});

test("puts the similarity before each message and shortens long ones", () => {
  const described = describeHits([{ text: "x".repeat(300), similarity: 0.4581 }]);

  const [, hit] = described.split("\n");
  expect(hit.startsWith('0.458 "xxx')).toBe(true);
  expect(hit.endsWith('..."')).toBe(true);
  expect(hit.length).toBeLessThan(140);
});

test("cuts a result down to the length the route accepts", () => {
  expect(fitResult("short")).toBe("short");
  expect(fitResult("x".repeat(MAX_TEXT_LENGTH + 50))).toHaveLength(MAX_TEXT_LENGTH);
});

import { expect, test, vi } from "vitest";
import type { Scores } from "./types";
import { MAX_WORDS, measureWordImpact, polarity } from "./wordImpact";

const scores = (positive: number, negative: number): Scores => ({
  positive,
  neutral: 1 - positive - negative,
  negative,
});

test("polarity is positive minus negative", () => {
  expect(polarity(scores(0.7, 0.1))).toBeCloseTo(0.6);
});

test("a word is positive when removing it makes the text less positive", async () => {
  const classify = vi.fn().mockResolvedValue([scores(0.2, 0.3), scores(0.8, 0.1)]);

  const words = await measureWordImpact("great food", scores(0.8, 0.1), classify);

  expect(classify.mock.calls[0][0]).toEqual(["food", "great"]);
  expect(words.map((word) => word.text)).toEqual(["great", " ", "food"]);
  expect(words[0].impact).toBeCloseTo(0.8);
  expect(words[1].impact).toBeNull();
  expect(words[2].impact).toBeCloseTo(0);
});

test("passes on the signal that cancels the scoring", async () => {
  const classify = vi.fn().mockResolvedValue([scores(0.2, 0.3), scores(0.8, 0.1)]);
  const { signal } = new AbortController();

  await measureWordImpact("great food", scores(0.8, 0.1), classify, signal);

  expect(classify.mock.calls[0][1]).toBe(signal);
});

test("keeps the scores of the text without each word", async () => {
  const classify = vi.fn().mockResolvedValue([scores(0.2, 0.3), scores(0.8, 0.1)]);

  const words = await measureWordImpact("great food", scores(0.8, 0.1), classify);

  expect(words[0].without).toEqual(scores(0.2, 0.3));
  expect(words[1].without).toBeNull();
  expect(words[2].without).toEqual(scores(0.8, 0.1));
});

test("a word is negative when removing it makes the text more positive", async () => {
  const classify = vi.fn().mockResolvedValue([scores(0.6, 0.1), scores(0.1, 0.7)]);

  const words = await measureWordImpact("awful food", scores(0.1, 0.7), classify);

  expect(words[0].impact).toBeCloseTo(-1.1);
});

test("does not test a single word, because removing it leaves nothing to score", async () => {
  const classify = vi.fn();

  const words = await measureWordImpact("Brilliant!", scores(0.9, 0.05), classify);

  expect(classify).not.toHaveBeenCalled();
  expect(words.every((word) => word.impact === null)).toBe(true);
});

test("only tests the first words of a very long text", async () => {
  const text = Array.from({ length: MAX_WORDS + 5 }, (_, index) => `word${index}`).join(" ");
  const classify = vi.fn(async (texts: string[]) => texts.map(() => scores(0.5, 0.2)));

  const words = await measureWordImpact(text, scores(0.5, 0.2), classify);

  expect(classify.mock.calls[0][0]).toHaveLength(MAX_WORDS);
  expect(words.filter((word) => word.impact !== null)).toHaveLength(MAX_WORDS);
});

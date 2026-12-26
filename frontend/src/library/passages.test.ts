import { expect, test } from "vitest";
import { MAX_PASSAGE_LENGTH, splitIntoPassages } from "./passages";

test("keeps each line as its own passage", () => {
  expect(splitIntoPassages("Late again.\n\n  Great shoes. Love them.  \r\n")).toEqual([
    "Late again.",
    "Great shoes. Love them.",
  ]);
});

test("splits a long paragraph on sentence ends and repeats the joining sentence", () => {
  const sentences = Array.from(
    { length: 12 },
    (_, i) => `Sentence ${i} ${"word ".repeat(16)}ends.`,
  );

  const passages = splitIntoPassages(sentences.join(" "));

  expect(passages.length).toBeGreaterThan(1);
  expect(passages.every((passage) => passage.length <= MAX_PASSAGE_LENGTH)).toBe(true);
  const joining = sentences.find((sentence) => passages[0].endsWith(sentence));
  expect(joining && passages[1].startsWith(joining)).toBe(true);
  for (const sentence of sentences) {
    expect(passages.some((passage) => passage.includes(sentence))).toBe(true);
  }
});

test("cuts text that has no sentence ends", () => {
  const passages = splitIntoPassages("x".repeat(MAX_PASSAGE_LENGTH * 2 + 10));

  expect(passages.map((passage) => passage.length)).toEqual([600, 600, 10]);
});

import { expect, test } from "vitest";
import { macroF1, scoreNamed, type JudgedText } from "./emotions";

const LABELS = ["joy", "anger", "neutral"];

/** A text the model finds these emotions in, the first one strongest, and the labels people gave. */
function judged(found: string[], chosen: string[]): JudgedText {
  const emotions = found.map((label, index) => ({
    label,
    score: 0.9 - index / 10,
    detected: true,
  }));
  return { emotions, chosen };
}

const TEXTS = [
  judged(["joy", "anger"], ["joy"]),
  judged(["joy"], ["anger"]),
  judged(["anger", "neutral"], ["neutral"]),
  judged(["neutral"], ["neutral"]),
];

test("counts agreement on the one emotion the page would name", () => {
  const { all, whenPeopleSawOne, byEmotion } = scoreNamed(TEXTS, LABELS);

  expect(all).toEqual({ named: 3, agreed: 0.3333 });
  expect(whenPeopleSawOne).toEqual({ named: 2, agreed: 0.5 });
  expect(byEmotion).toEqual([
    { label: "joy", named: 2, agreed: 0.5 },
    { label: "anger", named: 1, agreed: 0 },
  ]);
});

test("averages F1 over every label, a label nobody used included", () => {
  expect(macroF1(TEXTS, LABELS)).toBe(0.5556);
  expect(macroF1(TEXTS, [...LABELS, "grief"])).toBe(0.4167);
});

import { expect, test } from "vitest";
import { markSentences, scoreFlags } from "./backed";

test("marks only the sentences a person's mark touches", () => {
  const answer = "1. Boil the rice. Boil the rice. Add saffron.";
  const second = { start: 23, end: 27 };

  expect(answer.slice(second.start, second.end)).toBe("the ");
  expect(markSentences(answer, [second])).toEqual([
    { text: "Boil the rice.", madeUp: false },
    { text: "Boil the rice.", madeUp: true },
    { text: "Add saffron.", madeUp: false },
  ]);
});

test("does not count a mark that ends where the next sentence starts", () => {
  const answer = "Boil it well. Add saffron.";

  expect(markSentences(answer, [{ start: 0, end: 14 }]).map(({ madeUp }) => madeUp)).toEqual([
    true,
    false,
  ]);
});

test("scores what was flagged against what was marked", () => {
  const result = (madeUp: boolean, flagged: boolean) => ({ madeUp, flagged });

  expect(
    scoreFlags([
      result(true, true),
      result(true, false),
      result(false, true),
      result(false, true),
      result(false, false),
      result(false, false),
    ]),
  ).toEqual({ caught: 0.5, falseAlarms: 0.5, rightWhenFlagged: 0.3333 });
});

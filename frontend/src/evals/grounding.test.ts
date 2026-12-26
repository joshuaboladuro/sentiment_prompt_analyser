import { expect, test } from "vitest";
import { judge, scoreGrounding } from "./grounding";

test("counts an answer as right when it holds one that people gave", () => {
  expect(judge("It opened in the U.S. in 1,912 [1].", ["the US"])).toBe("right");
  expect(judge("It opened in 1912 [1].", ["1912"])).toBe("right");
  expect(judge("It opened in 19120 [1].", ["1912"])).toBe("other");
  expect(judge("The passages do not say when it opened.", ["1912"])).toBe("declined");
});

test("turns outcomes into shares of each kind of question", () => {
  const score = scoreGrounding([
    { kind: "answerable", outcome: "right" },
    { kind: "answerable", outcome: "declined" },
    { kind: "tricky", outcome: "other" },
    { kind: "elsewhere", outcome: "declined" },
  ]);

  expect(score).toEqual({
    answerable: { questions: 2, right: 0.5, declined: 0.5, other: 0 },
    tricky: { questions: 1, right: 0, declined: 0, other: 1 },
    elsewhere: { questions: 1, right: 0, declined: 1, other: 0 },
  });
});

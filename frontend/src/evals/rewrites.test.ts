import { expect, test } from "vitest";
import { scoreRewrites, type Rewrite } from "./rewrites";

const negative = (share: number) => ({ positive: 1 - share, neutral: 0, negative: share });

const good: Rewrite = {
  before: negative(0.8),
  after: negative(0.2),
  closeness: 0.9,
  sameClaim: 0.7,
  changed: false,
};

test("averages the negative share before and after", () => {
  const { negativeBefore, negativeAfter } = scoreRewrites(
    [good, { ...good, before: negative(0.6), after: negative(0.4) }],
    0.5,
  );

  expect(negativeBefore).toBe(0.7);
  expect(negativeAfter).toBe(0.3);
});

test("wants a rewrite to be kinder and to keep the point", () => {
  const harsher = { ...good, after: negative(0.9) };
  const changed = { ...good, sameClaim: 0.1 };

  const result = scoreRewrites([good, good, harsher, changed], 0.5);

  expect(result.kinder).toBe(0.75);
  expect(result.keptPoint).toBe(0.75);
  expect(result.kinderAndKept).toBe(0.5);
});

test("counts a message with no measured rewrite but leaves it out of the shares", () => {
  const { messages, measured, kinder } = scoreRewrites([good, null], 0.5);

  expect([messages, measured, kinder]).toEqual([2, 1, 1]);
});

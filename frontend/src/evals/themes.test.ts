import { expect, test } from "vitest";
import { scoreThemes } from "./themes";

const TOPICS = ["refund", "refund", "refund", "delivery", "delivery", "delivery"];

test("themes that match the topics score full marks", () => {
  const themes = [{ members: [0, 1, 2] }, { members: [3, 4, 5] }];

  expect(scoreThemes([{ topics: TOPICS, themes }])).toEqual({
    togetherAndRight: 1,
    found: 1,
    grouped: 1,
    themes: 2,
    topics: 2,
  });
});

test("one theme for everything finds every pair but is often wrong", () => {
  const { togetherAndRight, found } = scoreThemes([
    { topics: TOPICS, themes: [{ members: [0, 1, 2, 3, 4, 5] }] },
  ]);

  expect(togetherAndRight).toBe(0.4);
  expect(found).toBe(1);
});

test("a batch with no themes counts as nothing found, and batches are averaged", () => {
  const whole = { topics: TOPICS, themes: [{ members: [0, 1, 2] }, { members: [3, 4, 5] }] };

  expect(scoreThemes([whole, { topics: TOPICS, themes: [] }])).toMatchObject({
    togetherAndRight: 0.5,
    found: 0.5,
    grouped: 0.5,
  });
});

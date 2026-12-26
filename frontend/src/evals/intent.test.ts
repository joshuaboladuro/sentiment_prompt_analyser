import { expect, test } from "vitest";
import { averageRight, scoreIntent } from "./intent";

const REQUEST = { intent: "request", accepted: ["request", "suggestion"] };

test("counts every accepted label as right and names the commonest mistake", () => {
  const picked = ["request", "suggestion", "question", "question", "praise"];

  expect(scoreIntent(REQUEST, picked)).toEqual({
    intent: "request",
    texts: 5,
    right: 0.4,
    mistakenFor: { label: "question", share: 0.4 },
  });
});

test("has no mistake to name when every label is right", () => {
  expect(scoreIntent(REQUEST, ["request"]).mistakenFor).toBeNull();
});

test("averages the intents without weighing them by size", () => {
  expect(averageRight([{ right: 0.9 }, { right: 0.5 }])).toBe(0.7);
});

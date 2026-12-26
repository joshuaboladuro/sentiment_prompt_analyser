import { expect, test } from "vitest";
import { averageRight, scoreSet } from "./labels";

const REQUEST = { name: "request", accepted: ["request", "suggestion"] };

test("counts every accepted label as right and names the commonest mistake", () => {
  const picked = ["request", "suggestion", "question", "question", "praise"];

  expect(scoreSet(REQUEST, picked)).toEqual({
    name: "request",
    texts: 5,
    right: 0.4,
    mistakenFor: { label: "question", share: 0.4 },
  });
});

test("has no mistake to name when every label is right", () => {
  expect(scoreSet(REQUEST, ["request"]).mistakenFor).toBeNull();
});

test("averages the sets without weighing them by size", () => {
  expect(averageRight([{ right: 0.9 }, { right: 0.5 }])).toBe(0.7);
});

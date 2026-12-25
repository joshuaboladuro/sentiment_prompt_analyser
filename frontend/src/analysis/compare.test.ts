import { expect, test } from "vitest";
import { compareScores } from "./compare";

test("gives the change for each label as the gap between the two shown percentages", () => {
  const before = { positive: 0.2, neutral: 0.3, negative: 0.5 };
  const after = { positive: 0.7012, neutral: 0.2488, negative: 0.05 };

  expect(compareScores(before, after)).toEqual([
    { label: "positive", beforeTenths: 200, afterTenths: 701, changeTenths: 501 },
    { label: "neutral", beforeTenths: 300, afterTenths: 249, changeTenths: -51 },
    { label: "negative", beforeTenths: 500, afterTenths: 50, changeTenths: -450 },
  ]);
});

test("the changes always cancel out, because both sides add up to 100.0%", () => {
  const changes = compareScores(
    { positive: 1 / 3, neutral: 1 / 3, negative: 1 / 3 },
    { positive: 0.1234, neutral: 0.5678, negative: 0.3088 },
  );

  expect(changes.reduce((sum, change) => sum + change.changeTenths, 0)).toBe(0);
});

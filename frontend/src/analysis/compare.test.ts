import { expect, test } from "vitest";
import { compareScores, describeChange } from "./compare";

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

test("names the label that gained most and the one that lost most, and that the label changed", () => {
  const before = { positive: 0.05, neutral: 0.15, negative: 0.8 };
  const after = { positive: 0.6, neutral: 0.3, negative: 0.1 };

  expect(describeChange(before, after)).toBe(
    "The second version reads 55.0 points more positive and 70.0 points less negative, which moves it from negative to positive.",
  );
});

test("leaves the label out when it stays the same", () => {
  const before = { positive: 0.6, neutral: 0.3, negative: 0.1 };
  const after = { positive: 0.7, neutral: 0.2, negative: 0.1 };

  expect(describeChange(before, after)).toBe(
    "The second version reads 10.0 points more positive and 10.0 points less neutral.",
  );
});

test("includes neutral when that is where the score went", () => {
  const before = { positive: 0.001, neutral: 0.023, negative: 0.976 };
  const after = { positive: 0.013, neutral: 0.439, negative: 0.548 };

  expect(describeChange(before, after)).toBe(
    "The second version reads 41.6 points more neutral and 42.8 points less negative.",
  );
});

test("says so when the shown figures do not move", () => {
  const scores = { positive: 0.6, neutral: 0.3, negative: 0.1 };

  expect(describeChange(scores, { ...scores, positive: 0.60004, neutral: 0.29996 })).toBe(
    "The second version scores the same as the first.",
  );
});

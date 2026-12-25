import { expect, test } from "vitest";
import { formatPoints, formatTenths, toTenths } from "./percent";
import { LABELS, type Scores } from "./types";

function sum(tenths: Record<string, number>): number {
  return LABELS.reduce((total, label) => total + tenths[label], 0);
}

test("keeps one decimal place of each score", () => {
  const tenths = toTenths({ positive: 0.9123, neutral: 0.0701, negative: 0.0176 });

  expect(tenths).toEqual({ positive: 912, neutral: 70, negative: 18 });
});

test("adds up to exactly 100.0% when plain rounding would not", () => {
  const thirds: Scores = { positive: 1 / 3, neutral: 1 / 3, negative: 1 / 3 };
  const roundsUp: Scores = { positive: 0.33335, neutral: 0.33335, negative: 0.3333 };

  expect(sum(toTenths(thirds))).toBe(1000);
  expect(sum(toTenths(roundsUp))).toBe(1000);
});

test("gives the spare tenth to the score that lost the most", () => {
  const tenths = toTenths({ positive: 0.5004, neutral: 0.3001, negative: 0.1995 });

  expect(tenths).toEqual({ positive: 500, neutral: 300, negative: 200 });
});

test("formats tenths with one decimal place", () => {
  expect(formatTenths(912)).toBe("91.2%");
  expect(formatTenths(70)).toBe("7.0%");
  expect(formatTenths(1000)).toBe("100.0%");
});

test("formats a change as signed percentage points", () => {
  expect(formatPoints(0.1234)).toBe("+12.3");
  expect(formatPoints(-0.05)).toBe("\u22125.0");
});

test("shows no sign when the change rounds to zero", () => {
  expect(formatPoints(0)).toBe("0.0");
  expect(formatPoints(-0.0004)).toBe("0.0");
});

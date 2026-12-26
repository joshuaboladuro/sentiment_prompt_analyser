import { expect, test } from "vitest";
import { breakDown, sortsIntoGroups, worstGroupLine } from "./breakdown";
import type { Scores } from "./types";

const POSITIVE: Scores = { positive: 0.9, neutral: 0.07, negative: 0.03 };
const NEGATIVE: Scores = { positive: 0.05, neutral: 0.15, negative: 0.8 };

const results = (...scores: Scores[]) => scores.map((each) => ({ text: "x", scores: each }));

test("a column groups messages when its values repeat", () => {
  const groups = (...values: string[]) => sortsIntoGroups({ column: "product", values });

  expect(groups("mug", "lamp", "mug", "lamp")).toBe(true);
  expect(groups("mug", "", "mug", "lamp", "lamp")).toBe(true);
  expect(groups("mug", "mug", "mug", "mug")).toBe(false);
  expect(groups("1", "2", "3", "4")).toBe(false);
  expect(groups("", "", "", "")).toBe(false);
});

test("a column with no header or too many values is left alone", () => {
  const many = Array.from({ length: 63 }, (_, index) => `town ${index % 21}`);

  expect(sortsIntoGroups({ column: "", values: ["a", "a", "b", "b"] })).toBe(false);
  expect(sortsIntoGroups({ column: "town", values: many })).toBe(false);
});

const byProduct = (...values: string[]) => ({ column: "product", values });

test("splits each group by top label, the most negative first", () => {
  const { column, groups, blank } = breakDown(
    results(POSITIVE, NEGATIVE, POSITIVE, NEGATIVE, POSITIVE),
    byProduct("mug", "lamp", "mug", "mug", ""),
  );

  expect(column).toBe("product");
  expect(blank).toBe(1);
  expect(groups.map(({ name }) => name)).toEqual(["lamp", "mug"]);
  expect(groups[1].summary.counts).toEqual({ positive: 2, neutral: 0, negative: 1 });
  expect(groups[1].summary.total).toBe(3);
});

test("puts the bigger group first when the negative shares match", () => {
  const { groups } = breakDown(
    results(NEGATIVE, NEGATIVE, NEGATIVE),
    byProduct("mug", "lamp", "lamp"),
  );

  expect(groups.map(({ name }) => name)).toEqual(["lamp", "mug"]);
});

test("only counts the messages that were scored when a run is stopped early", () => {
  const { groups, blank } = breakDown(results(NEGATIVE, POSITIVE), byProduct("mug", "mug", "lamp"));

  expect(groups.map(({ name, summary }) => [name, summary.total])).toEqual([["mug", 2]]);
  expect(blank).toBe(0);
});

test("names the group with the largest negative share", () => {
  const { groups } = breakDown(
    results(NEGATIVE, NEGATIVE, POSITIVE, POSITIVE),
    byProduct("lamp", "mug", "mug", "mug"),
  );

  expect(worstGroupLine(groups)).toBe("The largest negative share was in lamp: 1 of 1 (100.0%).");
});

test("names no group when the lead is shared or nothing read negative", () => {
  const columns = byProduct("mug", "lamp");

  expect(worstGroupLine(breakDown(results(NEGATIVE, NEGATIVE), columns).groups)).toBeNull();
  expect(worstGroupLine(breakDown(results(POSITIVE, POSITIVE), columns).groups)).toBeNull();
  expect(worstGroupLine([])).toBeNull();
});

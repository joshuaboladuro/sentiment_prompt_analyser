import { expect, test } from "vitest";
import { checkableSentences, measureSupport, wordShare } from "./support";

const PASSAGES = ["The parcel arrived 9 days late.", "Refunds take a week to reach the bank."];

test("counts the sentences that share words with a passage and names the rest", () => {
  expect(measureSupport("The parcel was late [1]. Buy a fast boat.", PASSAGES)).toEqual({
    sentences: 2,
    backed: 1,
    unbacked: ["Buy a fast boat."],
  });
});

test("measures the share against one passage at a time", () => {
  expect(wordShare("Parcel refunds", PASSAGES)).toBe(0.5);
  expect(wordShare("Refunds reach the bank", PASSAGES)).toBe(1);
  expect(wordShare("Refunds reach the bank", [])).toBe(0);
});

test("checks numbers however short they are", () => {
  expect(wordShare("9 days", PASSAGES)).toBe(1);
  expect(wordShare("7 days", PASSAGES)).toBe(0.5);
});

test("leaves out list numbers and sentences with nothing to check", () => {
  expect(checkableSentences("1. Ask the bank.\n2. Wait a week.\nIt is.")).toEqual([
    "Ask the bank.",
    "Wait a week.",
  ]);
});

test("does not count a trailing citation as a sentence", () => {
  expect(measureSupport("The parcel was late. [1, 2]", PASSAGES)).toEqual({
    sentences: 1,
    backed: 1,
    unbacked: [],
  });
});

test("has nothing to count in an empty answer", () => {
  expect(measureSupport("", PASSAGES)).toEqual({ sentences: 0, backed: 0, unbacked: [] });
});

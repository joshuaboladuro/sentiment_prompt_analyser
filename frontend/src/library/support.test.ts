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

test("measures the share against all the passages together", () => {
  expect(wordShare("Parcel refunds", PASSAGES)).toBe(1);
  expect(wordShare("Parcel refunds by drone", PASSAGES)).toBeCloseTo(2 / 3);
  expect(wordShare("Refunds reach the bank", [])).toBe(0);
});

test("matches a word whatever its ending", () => {
  const passages = ["Can I change the delivery address after placing an order?"];

  expect(wordShare("Deliveries, changes, orders placed", passages)).toBe(1);
});

test("backs a sentence that sums up and quotes several short reviews", () => {
  const reviews = [
    "Delivery took nearly three weeks and nobody told me why.",
    "My parcel was meant to arrive on Monday and it still has not turned up.",
  ];
  const answer =
    "Delays are common: “Delivery took nearly three weeks” [1] and a parcel due on Monday “still has not turned up” [2].";

  expect(measureSupport(answer, reviews)).toEqual({ sentences: 1, backed: 1, unbacked: [] });
});

test("does not back a number the passages do not give", () => {
  expect(wordShare("The parcel arrived 9 days late", PASSAGES)).toBe(1);
  expect(wordShare("The parcel arrived 7 days late", PASSAGES)).toBe(0);
});

test("looks past words about the passages themselves", () => {
  expect(checkableSentences("Based on the passages provided:\nAsk the bank.")).toEqual([
    "Ask the bank.",
  ]);
});

test("leaves out list numbers and sentences with nothing to check", () => {
  expect(checkableSentences("1. Ask the bank.\n2. Wait a week.\nIt is.")).toEqual([
    "Ask the bank.",
    "Wait a week.",
  ]);
});

test("does not hold it against an answer that the passages leave the question open", () => {
  const nothingFound = "The passages do not say which drone was used.";
  expect(measureSupport(nothingFound, PASSAGES)).toEqual({
    sentences: 0,
    backed: 0,
    unbacked: [],
  });

  const guess = "The passages do not say, but a drone probably flew it over.";
  expect(measureSupport(guess, PASSAGES).unbacked).toEqual([guess]);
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

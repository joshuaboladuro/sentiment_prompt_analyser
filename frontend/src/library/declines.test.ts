import { expect, test } from "vitest";
import { declines } from "./declines";

test.each([
  "The passages do not state who built the bridge.",
  "The passages don’t mention a second treaty [2].",
  "This is not specified in the passages.",
  "No passage says when the station closed.",
  "The answer cannot be determined from the passages.",
  "I cannot provide the population from these passages.",
  "The treaty does not appear in these passages.",
  "None of the numbered passages cover this.",
])("hears that there is no answer in: %s", (answer) => {
  expect(declines(answer)).toBe(true);
});

test.each([
  "The bridge was built by the Romans [1].",
  "The king did not sign the treaty [3].",
  "It has no roof [2].",
])("does not take a plain answer for a refusal: %s", (answer) => {
  expect(declines(answer)).toBe(false);
});

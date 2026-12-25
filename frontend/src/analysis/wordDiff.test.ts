import { expect, test } from "vitest";
import { countChanged, diffWords } from "./wordDiff";

function changedWords(tokens: { text: string; changed: boolean }[]): string[] {
  return tokens.filter((token) => token.changed).map((token) => token.text);
}

test("marks the words taken out of the first version and put into the second", () => {
  const diff = diffWords("Fix this now.", "Could you fix this please?");

  expect(changedWords(diff.before)).toEqual(["now"]);
  expect(changedWords(diff.after)).toEqual(["Could", "you", "please"]);
});

test("treats a change of capital letter or punctuation as the same word", () => {
  const diff = diffWords("Fix it, now", "fix it now!");

  expect(countChanged(diff.before)).toBe(0);
  expect(countChanged(diff.after)).toBe(0);
});

test("only marks one copy when a repeated word is removed once", () => {
  const diff = diffWords("very very late", "very late");

  expect(countChanged(diff.before)).toBe(1);
  expect(countChanged(diff.after)).toBe(0);
});

test("marks every word when the two versions share none", () => {
  const diff = diffWords("Terrible service", "Lovely staff today");

  expect(changedWords(diff.before)).toEqual(["Terrible", "service"]);
  expect(changedWords(diff.after)).toEqual(["Lovely", "staff", "today"]);
});

test("keeps spaces and punctuation so each version can be put back together", () => {
  const diff = diffWords("Fix this now.", "Fix this, please.");

  expect(diff.before.map((token) => token.text).join("")).toBe("Fix this now.");
  expect(diff.after.map((token) => token.text).join("")).toBe("Fix this, please.");
});

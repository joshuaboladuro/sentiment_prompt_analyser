import { expect, test } from "vitest";
import { hasEmoji, hasWords, spaceEmoji } from "./emoji";

test("puts spaces around emoji that touch a word", () => {
  expect(spaceEmoji("This is awful😡")).toBe("This is awful 😡 ");
  expect(spaceEmoji("love❤️it")).toBe("love ❤️ it");
});

test("keeps a run of emoji and their modifiers together", () => {
  expect(spaceEmoji("ours👨‍👩‍👧👍🏽now")).toBe("ours 👨‍👩‍👧👍🏽 now");
});

test("knows emoji from other symbols", () => {
  expect(hasEmoji("Great ⭐")).toBe(true);
  expect(hasEmoji("£5 © 2026, 100% → #1")).toBe(false);
});

test("counts letters in any alphabet as words, but not figures or emoji", () => {
  expect(hasWords("ok 👍")).toBe(true);
  expect(hasWords("Спасибо")).toBe(true);
  expect(hasWords("👍 10/10!")).toBe(false);
});

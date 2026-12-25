import { expect, test } from "vitest";
import { splitWords, withoutToken } from "./words";

test("separates words from spaces and punctuation without losing any text", () => {
  const tokens = splitWords("Great, isn't it?");

  expect(tokens.filter((token) => token.isWord).map((token) => token.text)).toEqual([
    "Great",
    "isn't",
    "it",
  ]);
  expect(tokens.map((token) => token.text).join("")).toBe("Great, isn't it?");
});

test("removes one word and tidies the gap it leaves", () => {
  const tokens = splitWords("not very good");
  const very = tokens.findIndex((token) => token.text === "very");

  expect(withoutToken(tokens, very)).toBe("not good");
});

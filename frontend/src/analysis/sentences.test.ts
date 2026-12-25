import { expect, test } from "vitest";
import { splitSentences } from "./sentences";

test("splits on sentence endings and trims each part", () => {
  const text = "The food was great!  Service was slow though. Would I go back? Maybe.";

  expect(splitSentences(text)).toEqual([
    "The food was great!",
    "Service was slow though.",
    "Would I go back?",
    "Maybe.",
  ]);
});

test("keeps a single sentence whole", () => {
  expect(splitSentences("Just one thought here")).toEqual(["Just one thought here"]);
});

test("treats line breaks as sentence breaks", () => {
  expect(splitSentences("First line\nSecond line")).toEqual(["First line", "Second line"]);
});

test("returns nothing for blank text", () => {
  expect(splitSentences("   \n ")).toEqual([]);
});

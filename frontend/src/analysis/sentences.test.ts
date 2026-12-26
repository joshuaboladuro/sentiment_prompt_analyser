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

test("keeps the number of a list item with its sentence", () => {
  expect(splitSentences("1. Pack the box.\n2) Send it back.\nPaid in 2025. Thanks.")).toEqual([
    "1. Pack the box.",
    "2) Send it back.",
    "Paid in 2025.",
    "Thanks.",
  ]);
});

test("does not lose a number with nothing after it", () => {
  expect(splitSentences("How many stars? 5.")).toEqual(["How many stars?", "5."]);
});

test("keeps a title with the name after it", () => {
  expect(splitSentences("Dr. Smith was great. I saw Mrs. Lee too.\nAsk the Dr.\nBye.")).toEqual([
    "Dr. Smith was great.",
    "I saw Mrs. Lee too.",
    "Ask the Dr.",
    "Bye.",
  ]);
});

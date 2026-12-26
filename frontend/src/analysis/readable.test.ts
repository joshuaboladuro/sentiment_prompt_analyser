import { expect, test } from "vitest";
import { readable } from "./readable";

test("turns styled letters into plain ones", () => {
  expect(readable("𝗟𝗼𝘃𝗲 it, 𝘵𝘩𝘢𝘯𝘬𝘴")).toBe("Love it, thanks");
  // Italic h and script B sit outside the main block.
  expect(readable("𝑤ℎ𝑦 ℬ𝒶𝒹")).toBe("why Bad");
});

test("puts spaces around emoji that touch a word", () => {
  expect(readable("awful😡")).toBe("awful 😡 ");
});

test("leaves accents, symbols and other alphabets alone", () => {
  expect(readable("Café… £5 ½ off™ Спасибо ＯＫ")).toBe("Café… £5 ½ off™ Спасибо ＯＫ");
});

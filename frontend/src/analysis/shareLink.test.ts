import { expect, test } from "vitest";
import { buildShareLink, readSharedText } from "./shareLink";

const PAGE = "https://example.com/";

test("a shared link gives back exactly the text it was made from", () => {
  const text = "Loved it & 100% would return!\nSecond line #2 ?";

  const link = buildShareLink(text, PAGE);

  expect(readSharedText(new URL(link).hash, 2000)).toBe(text);
});

test("keeps the text after the # so it is never sent to a server", () => {
  const link = new URL(buildShareLink("private words", PAGE));

  expect(link.search).toBe("");
  expect(link.pathname).toBe("/");
});

test("replaces text already in the link", () => {
  const link = buildShareLink("new", `${PAGE}#text=old`);

  expect(readSharedText(new URL(link).hash, 2000)).toBe("new");
});

test("cuts shared text to the length the text box allows", () => {
  expect(readSharedText(`#text=${"x".repeat(50)}`, 10)).toBe("x".repeat(10));
});

test("returns nothing when the link carries no text", () => {
  expect(readSharedText("", 2000)).toBeNull();
  expect(readSharedText("#other=1", 2000)).toBeNull();
});

import { expect, test } from "vitest";
import { parseCsv, toCsv } from "./csv";

test("parses plain rows with either kind of line ending", () => {
  expect(parseCsv("a,b\r\nc,d\ne,f")).toEqual([
    ["a", "b"],
    ["c", "d"],
    ["e", "f"],
  ]);
});

test("parses quoted fields holding commas, quotes and line breaks", () => {
  const text = 'id,review\n1,"Great, really ""great"" stuff"\n2,"Two\nlines"\n';

  expect(parseCsv(text)).toEqual([
    ["id", "review"],
    ["1", 'Great, really "great" stuff'],
    ["2", "Two\nlines"],
  ]);
});

test("keeps a quote that is part of the text, such as inches", () => {
  expect(parseCsv('review,stars\nThe 27" screen broke,1\nLoved it,5\n')).toEqual([
    ["review", "stars"],
    ['The 27" screen broke', "1"],
    ["Loved it", "5"],
  ]);
});

test("keeps empty fields", () => {
  expect(parseCsv("a,,c\n,,")).toEqual([
    ["a", "", "c"],
    ["", "", ""],
  ]);
});

test("writes only the quotes a field needs", () => {
  expect(toCsv([["plain", "has, comma", 'has "quote"', "two\nlines"]])).toBe(
    'plain,"has, comma","has ""quote""","two\nlines"\r\n',
  );
});

test("what is written can be read back unchanged", () => {
  const rows = [
    ["text", "label"],
    ['He said "no", twice\nthen left', "negative"],
  ];

  expect(parseCsv(toCsv(rows))).toEqual(rows);
});

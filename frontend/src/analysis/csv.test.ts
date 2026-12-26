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

test("uses the header separator even when a review contains a comma", () => {
  const text =
    "date;product;review\r\n" +
    "2026-10-05;kettle;Stopped working after two days\r\n" +
    "2026-10-06;kettle;Boils fast, lovely to use\r\n";

  expect(parseCsv(text)).toEqual([
    ["date", "product", "review"],
    ["2026-10-05", "kettle", "Stopped working after two days"],
    ["2026-10-06", "kettle", "Boils fast, lovely to use"],
  ]);
});

test("ignores quoted separators in the first nonempty row", () => {
  expect(parseCsv('\n"name, ""id""";review\n1;"Good; really"')).toEqual([
    [""],
    ['name, "id"', "review"],
    ["1", "Good; really"],
  ]);
  expect(parseCsv('"name; id",review\n1,"Good; really"')).toEqual([
    ["name; id", "review"],
    ["1", "Good; really"],
  ]);
});

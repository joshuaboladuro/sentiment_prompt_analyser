import { expect, test, vi } from "vitest";
import {
  classifyInChunks,
  messagesFromCsv,
  messagesFromLines,
  resultsToCsv,
  summarise,
} from "./batch";
import { parseCsv } from "./csv";
import type { Scores } from "./types";

const POSITIVE: Scores = { positive: 0.9, neutral: 0.07, negative: 0.03 };
const NEGATIVE: Scores = { positive: 0.05, neutral: 0.15, negative: 0.8 };

test("takes one message per line and drops blank lines", () => {
  expect(messagesFromLines("first\r\n\n  second  \n")).toEqual(["first", "second"]);
});

test("takes the first CSV column and skips a recognisable header", () => {
  const csv = 'Review,stars\n"Loved it, truly",5\nNever again,1\n';

  expect(messagesFromCsv(csv)).toEqual(["Loved it, truly", "Never again"]);
});

test("keeps the first CSV row when it is not a header", () => {
  expect(messagesFromCsv("Loved it\nNever again\n")).toEqual(["Loved it", "Never again"]);
});

test("scores every message in order and reports progress after each chunk", async () => {
  const messages = Array.from({ length: 60 }, (_, index) => `message ${index}`);
  const classify = vi.fn(async (texts: string[]) => texts.map(() => POSITIVE));
  const progress: number[] = [];

  const results = await classifyInChunks(messages, classify, (done) => progress.push(done));

  expect(results.map((result) => result.text)).toEqual(messages);
  expect(progress).toEqual([25, 50, 60]);
});

test("summarises how many messages got each top label", () => {
  const results = [POSITIVE, POSITIVE, NEGATIVE, POSITIVE].map((scores) => ({ text: "x", scores }));

  expect(summarise(results)).toEqual({
    total: 4,
    counts: { positive: 3, neutral: 0, negative: 1 },
    shares: { positive: 0.75, neutral: 0, negative: 0.25 },
  });
});

test("exports one row per message with its label and exact percentages", () => {
  const csv = resultsToCsv([
    { text: 'Said "wow", twice', scores: POSITIVE },
    { text: "Awful", scores: NEGATIVE },
  ]);

  expect(parseCsv(csv)).toEqual([
    ["text", "label", "positive_percent", "neutral_percent", "negative_percent"],
    ['Said "wow", twice', "positive", "90.0", "7.0", "3.0"],
    ["Awful", "negative", "5.0", "15.0", "80.0"],
  ]);
});

test("stops spreadsheet formulas in exported text from running", () => {
  const csv = resultsToCsv([{ text: "=HYPERLINK(\"http://bad.example\")", scores: NEGATIVE }]);

  expect(parseCsv(csv)[1][0]).toBe("'=HYPERLINK(\"http://bad.example\")");
});

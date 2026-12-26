import { expect, test, vi } from "vitest";
import { analyseInChunks, countEmotions, resultsToCsv, summarise } from "./batch";
import { parseCsv } from "./csv";
import type { Emotion } from "./emotions";
import type { Scores } from "./types";

const POSITIVE: Scores = { positive: 0.9, neutral: 0.07, negative: 0.03 };
const NEGATIVE: Scores = { positive: 0.05, neutral: 0.15, negative: 0.8 };
const GRATITUDE: Emotion = { label: "gratitude", score: 0.8694, detected: true };
const ANNOYANCE: Emotion = { label: "annoyance", score: 0.55, detected: true };

test("analyses every message in order and reports progress after each chunk", async () => {
  const messages = Array.from({ length: 60 }, (_, index) => `message ${index}`);
  const classify = vi.fn(async (texts: string[]) => texts.map(() => POSITIVE));
  const readEmotions = vi.fn(async (texts: string[]) => texts.map(() => [GRATITUDE]));
  const progress: number[] = [];

  const results = await analyseInChunks(messages, { classify, readEmotions }, (done) =>
    progress.push(done),
  );

  expect(results.map((result) => result.text)).toEqual(messages);
  expect(results.every((result) => result.emotion === GRATITUDE)).toBe(true);
  expect(progress).toEqual([25, 50, 60]);
});

test("stops before the next chunk and keeps what was scored", async () => {
  const messages = Array.from({ length: 60 }, (_, index) => `message ${index}`);
  const classify = vi.fn(async (texts: string[]) => texts.map(() => POSITIVE));
  const readEmotions = vi.fn(async (texts: string[]) => texts.map(() => []));
  const stopper = new AbortController();

  const results = await analyseInChunks(
    messages,
    { classify, readEmotions },
    (done) => done === 50 && stopper.abort(),
    stopper.signal,
  );

  expect(results.map((result) => result.text)).toEqual(messages.slice(0, 50));
  expect(classify).toHaveBeenCalledTimes(2);
});

test("still scores sentiment when the emotions cannot be read", async () => {
  const classify = vi.fn().mockResolvedValue([NEGATIVE]);
  const readEmotions = vi.fn().mockRejectedValue(new Error("model missing"));

  const results = await analyseInChunks(["Awful"], { classify, readEmotions }, () => {});

  expect(results).toEqual([{ text: "Awful", scores: NEGATIVE, emotion: null }]);
});

test("counts the clearest emotions, most common first", () => {
  const results = [ANNOYANCE, GRATITUDE, null, ANNOYANCE].map((emotion) => ({
    text: "x",
    scores: NEGATIVE,
    emotion,
  }));

  expect(countEmotions(results)).toEqual([
    ["annoyance", 2],
    ["gratitude", 1],
  ]);
});

test("summarises how many messages got each top label", () => {
  const results = [POSITIVE, POSITIVE, NEGATIVE, POSITIVE].map((scores) => ({ text: "x", scores }));

  expect(summarise(results)).toEqual({
    total: 4,
    counts: { positive: 3, neutral: 0, negative: 1 },
    shares: { positive: 0.75, neutral: 0, negative: 0.25 },
  });
});

test("exports one row per message with its label, exact percentages and emotion", () => {
  const csv = resultsToCsv([
    { text: 'Said "wow", twice', scores: POSITIVE, emotion: GRATITUDE },
    { text: "Awful", scores: NEGATIVE, emotion: null },
  ]);

  expect(parseCsv(csv)).toEqual([
    [
      "text",
      "label",
      "positive_percent",
      "neutral_percent",
      "negative_percent",
      "emotion",
      "emotion_percent",
    ],
    ['Said "wow", twice', "positive", "90.0", "7.0", "3.0", "gratitude", "86.9"],
    ["Awful", "negative", "5.0", "15.0", "80.0", "", ""],
  ]);
});

test("adds a theme column when the messages have been grouped", () => {
  const csv = resultsToCsv(
    [
      { text: "Parcel was late", scores: NEGATIVE, emotion: null },
      { text: "Lovely colour", scores: POSITIVE, emotion: null },
    ],
    { themes: ["late, parcel", null] },
  );

  const [header, late, colour] = parseCsv(csv);
  expect(header.at(-1)).toBe("theme");
  expect(late.at(-1)).toBe("late, parcel");
  expect(colour.at(-1)).toBe("");
});

test("adds a date column before the theme when the messages came with dates", () => {
  const csv = resultsToCsv(
    [
      { text: "Parcel was late", scores: NEGATIVE, emotion: null },
      { text: "Lovely colour", scores: POSITIVE, emotion: null },
    ],
    { days: ["2026-10-05", null], themes: ["late, parcel", null] },
  );

  const [header, late, colour] = parseCsv(csv);
  expect(header.slice(-2)).toEqual(["date", "theme"]);
  expect(late.slice(-2)).toEqual(["2026-10-05", "late, parcel"]);
  expect(colour.slice(-2)).toEqual(["", ""]);
});

test("keeps the grouping columns of the uploaded file between the date and the theme", () => {
  const csv = resultsToCsv(
    [
      { text: "Parcel was late", scores: NEGATIVE, emotion: null },
      { text: "Lovely colour", scores: POSITIVE, emotion: null },
    ],
    {
      days: ["2026-10-05", null],
      columns: [
        { column: "product", values: ["kettle", ""] },
        { column: "region", values: ["North", "=1+1"] },
      ],
      themes: ["late, parcel", null],
    },
  );

  expect(parseCsv(csv).map((row) => row.slice(-4))).toEqual([
    ["date", "product", "region", "theme"],
    ["2026-10-05", "kettle", "North", "late, parcel"],
    ["", "", "'=1+1", ""],
  ]);
});

test("renames a kept column that shares a name with one of the results", () => {
  const csv = resultsToCsv([{ text: "Awful", scores: NEGATIVE, emotion: null }], {
    columns: [{ column: "label", values: ["complaint"] }],
  });

  const [header, row] = parseCsv(csv);
  expect(header.at(-1)).toBe("original_label");
  expect(row.at(-1)).toBe("complaint");
});

test("leaves the date column out when no date could be read", () => {
  const csv = resultsToCsv([{ text: "Awful", scores: NEGATIVE, emotion: null }], { days: [null] });

  expect(parseCsv(csv)[0]).not.toContain("date");
});

test("stops spreadsheet formulas in exported text from running", () => {
  const csv = resultsToCsv([
    { text: '=HYPERLINK("http://bad.example")', scores: NEGATIVE, emotion: null },
  ]);

  expect(parseCsv(csv)[1][0]).toBe('\'=HYPERLINK("http://bad.example")');
});

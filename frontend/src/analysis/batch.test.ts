import { expect, test, vi } from "vitest";
import {
  analyseInChunks,
  countEmotions,
  describeLoad,
  messagesFromCsv,
  messagesFromFile,
  messagesFromLines,
  resultsToCsv,
  summarise,
} from "./batch";
import { parseCsv } from "./csv";
import type { Emotion } from "./emotions";
import type { Scores } from "./types";

const POSITIVE: Scores = { positive: 0.9, neutral: 0.07, negative: 0.03 };
const NEGATIVE: Scores = { positive: 0.05, neutral: 0.15, negative: 0.8 };
const GRATITUDE: Emotion = { label: "gratitude", score: 0.8694, detected: true };
const ANNOYANCE: Emotion = { label: "annoyance", score: 0.55, detected: true };

test("takes one message per line and drops blank lines", () => {
  expect(messagesFromLines("first\r\n\n  second  \n")).toEqual(["first", "second"]);
});

test("takes the first CSV column and skips a recognisable header", () => {
  const csv = 'Review,stars\n"Loved it, truly",5\nNever again,1\n';

  expect(messagesFromCsv(csv)).toEqual({
    messages: ["Loved it, truly", "Never again"],
    column: "Review",
    dates: null,
  });
});

test("finds the message column by its header wherever it sits", () => {
  const csv = 'id,date,Comment,stars\n1,2026-01-04,"Loved it, truly",5\n2,2026-01-05,,3\n3\n';

  expect(messagesFromCsv(csv)).toEqual({
    messages: ["Loved it, truly"],
    column: "Comment",
    dates: { column: "date", days: ["2026-01-04"] },
  });
});

test("keeps the first CSV row when no header is recognised", () => {
  expect(messagesFromCsv("Loved it,5\nNever again,1\n")).toEqual({
    messages: ["Loved it", "Never again"],
    column: null,
    dates: null,
  });
});

test("reads a CSV file and keeps each cell on one line", async () => {
  const file = new File(['review\n"Loved it,\ntruly"\nNever again\n'], "Reviews.CSV");

  expect(await messagesFromFile(file)).toEqual({
    messages: ["Loved it, truly", "Never again"],
    column: "review",
    dates: null,
  });
});

test("reads any other file one message per line", async () => {
  const file = new File(["review\n\nsecond\n"], "notes.txt");

  expect(await messagesFromFile(file)).toEqual({
    messages: ["review", "second"],
    column: null,
    dates: null,
  });
});

test("keeps each date beside its message and drops the rows with no message", () => {
  const csv = "Created At,text\n2026-10-05 09:12,Loved it\n2026-10-06,\n05/10/2026,Awful\n";

  expect(messagesFromCsv(csv).dates).toEqual({
    column: "Created At",
    days: ["2026-10-05", null],
  });
});

test("says where the dates came from, or that they could not be read", () => {
  const loaded = { messages: ["a", "b"], column: "review" };

  expect(
    describeLoad("r.csv", { ...loaded, dates: { column: "date", days: ["2026-10-05", null] } }),
  ).toBe("Read 2 messages from the review column of r.csv, with their dates from the date column.");
  expect(describeLoad("r.csv", { ...loaded, dates: { column: "date", days: [null, null] } })).toBe(
    "Read 2 messages from the review column of r.csv. The date column could not be read as dates, which need the year first, like 2026-10-05.",
  );
});

test("says which column of which file the messages came from", () => {
  const two = ["a", "b"];

  expect(describeLoad("reviews.csv", { messages: two, column: "review", dates: null })).toBe(
    "Read 2 messages from the review column of reviews.csv.",
  );
  expect(describeLoad("export.csv", { messages: ["a"], column: null, dates: null })).toBe(
    "Read 1 message from the first column of export.csv.",
  );
  expect(describeLoad("notes.txt", { messages: two, column: null, dates: null })).toBe(
    "Read 2 messages from notes.txt.",
  );
});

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

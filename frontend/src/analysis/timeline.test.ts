import { expect, test } from "vitest";
import { buildTimeline, mostNegative, parseDay, periodName, worstPeriodLine } from "./timeline";
import type { Scores, SentimentResult } from "./types";

const POSITIVE: Scores = { positive: 0.9, neutral: 0.07, negative: 0.03 };
const NEUTRAL: Scores = { positive: 0.1, neutral: 0.8, negative: 0.1 };
const NEGATIVE: Scores = { positive: 0.05, neutral: 0.15, negative: 0.8 };

function scored(...scores: Scores[]): SentimentResult[] {
  return scores.map((each, position) => ({ text: `message ${position}`, scores: each }));
}

test("reads the day from dates that put the year first", () => {
  expect(parseDay("2026-10-05")).toBe("2026-10-05");
  expect(parseDay(" 2026/1/9 14:30 ")).toBe("2026-01-09");
  expect(parseDay("2026-10-05T08:15:00Z")).toBe("2026-10-05");
});

test("refuses dates it could misread or that do not exist", () => {
  expect(parseDay("04/05/2026")).toBeNull();
  expect(parseDay("5 October 2026")).toBeNull();
  expect(parseDay("2026-02-30")).toBeNull();
  expect(parseDay("2026-13-01")).toBeNull();
  expect(parseDay("")).toBeNull();
});

test("refuses the dates a database fills in for a missing one", () => {
  expect(parseDay("1900-01-01")).toBeNull();
  expect(parseDay("1970-01-01 00:00:00")).toBeNull();
  expect(parseDay("9999-12-31")).toBeNull();
});

test("counts top labels day by day and keeps the empty days in between", () => {
  const timeline = buildTimeline(scored(POSITIVE, NEGATIVE, NEGATIVE, NEUTRAL), [
    "2026-10-05",
    "2026-10-07",
    "2026-10-05",
    null,
  ]);

  expect(timeline).toEqual({
    period: "day",
    buckets: [
      { start: "2026-10-05", total: 2, counts: { positive: 1, neutral: 0, negative: 1 } },
      { start: "2026-10-06", total: 0, counts: { positive: 0, neutral: 0, negative: 0 } },
      { start: "2026-10-07", total: 1, counts: { positive: 0, neutral: 0, negative: 1 } },
    ],
    undated: 1,
  });
});

test("groups by weeks that start on a Monday once the dates span more than 31 days", () => {
  // 1 October 2026 is a Thursday and 2 November is a Monday.
  const timeline = buildTimeline(scored(POSITIVE, NEGATIVE), ["2026-10-01", "2026-11-02"]);

  expect(timeline?.period).toBe("week");
  expect(timeline?.buckets.map((bucket) => bucket.start)).toEqual([
    "2026-09-28",
    "2026-10-05",
    "2026-10-12",
    "2026-10-19",
    "2026-10-26",
    "2026-11-02",
  ]);
  expect(timeline?.buckets.at(-1)?.counts.negative).toBe(1);
});

test("groups by month once the dates span more than 26 weeks", () => {
  const timeline = buildTimeline(scored(POSITIVE, NEGATIVE), ["2025-11-30", "2026-06-01"]);

  expect(timeline?.period).toBe("month");
  expect(timeline?.buckets).toHaveLength(8);
  expect(timeline?.buckets[0].start).toBe("2025-11-01");
  expect(timeline?.buckets.at(-1)?.start).toBe("2026-06-01");
});

test("groups by year once the dates span more than three years", () => {
  const timeline = buildTimeline(scored(POSITIVE, NEGATIVE), ["2022-11-30", "2026-06-01"]);

  expect(timeline?.period).toBe("year");
  expect(timeline?.buckets.map((bucket) => bucket.start)).toEqual([
    "2022-01-01",
    "2023-01-01",
    "2024-01-01",
    "2025-01-01",
    "2026-01-01",
  ]);
  expect(timeline?.buckets.at(-1)?.counts.negative).toBe(1);
});

test("gives nothing when there is no trend to draw", () => {
  expect(buildTimeline(scored(POSITIVE, NEGATIVE), [null, null])).toBeNull();
  expect(buildTimeline(scored(POSITIVE, NEGATIVE), ["2026-10-05", "2026-10-05"])).toBeNull();
});

test("finds the period with the largest negative share, the earlier one on a tie", () => {
  const timeline = buildTimeline(
    scored(NEGATIVE, POSITIVE, NEGATIVE, POSITIVE, NEGATIVE, POSITIVE, POSITIVE),
    [
      "2026-10-05",
      "2026-10-05",
      "2026-10-06",
      "2026-10-06",
      "2026-10-07",
      "2026-10-07",
      "2026-10-07",
    ],
  )!;

  expect(mostNegative(timeline.buckets)?.start).toBe("2026-10-05");
  expect(mostNegative(timeline.buckets.slice(2))?.start).toBe("2026-10-07");
});

test("has no most negative period when nothing read negative", () => {
  const timeline = buildTimeline(scored(POSITIVE, NEUTRAL), ["2026-10-05", "2026-10-06"])!;

  expect(mostNegative(timeline.buckets)).toBeNull();
});

test("names a day or week by its first day and a month or year by its name", () => {
  expect(periodName("2026-10-05", "day")).toBe("5 Oct");
  expect(periodName("2026-10-05", "week")).toBe("5 Oct");
  expect(periodName("2026-10-01", "month")).toBe("Oct 2026");
  expect(periodName("2026-01-01", "year")).toBe("2026");
});

test("names the period with the largest negative share in a sentence", () => {
  const tense = { positive: 1, neutral: 0, negative: 2 };
  const quiet = { positive: 3, neutral: 1, negative: 0 };
  const buckets = [
    { start: "2026-10-05", total: 4, counts: quiet },
    { start: "2026-10-12", total: 3, counts: tense },
  ];

  expect(worstPeriodLine({ period: "week", buckets, undated: 0 })).toBe(
    "The largest negative share was in the week of 12 Oct: 2 of 3 (66.7%).",
  );
  expect(worstPeriodLine({ period: "day", buckets: buckets.slice(0, 1), undated: 0 })).toBeNull();
});

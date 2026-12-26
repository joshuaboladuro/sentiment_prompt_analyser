import { expect, test } from "vitest";
import type { BatchResult } from "./batch";
import { breakDown } from "./breakdown";
import { batchReport } from "./report";
import type { Timeline } from "./timeline";

function result(text: string, positive: number, negative: number, emotion?: string): BatchResult {
  return {
    text,
    scores: { positive, neutral: 1 - positive - negative, negative },
    emotion: emotion ? { label: emotion, score: 0.7, detected: true } : null,
  };
}

const RESULTS = [
  result("Parcel is late", 0.05, 0.8, "annoyance"),
  result("Love the phone", 0.9, 0.03, "love"),
  result("Late parcel again", 0.02, 0.95, "annoyance"),
  result("My parcel never came", 0.1, 0.6),
];

test("opens with the split by top label, adding up to 100.0%", () => {
  const report = batchReport({ results: RESULTS, themes: null, timeline: null });

  expect(report.split("\n").slice(0, 8)).toEqual([
    "# Sentiment report",
    "",
    "4 messages scored. Each one counts under its highest of positive, neutral and negative.",
    "",
    "## Split by top label",
    "",
    "- Positive: 25.0% (1 of 4)",
    "- Neutral: 0.0% (0 of 4)",
  ]);
  expect(report).toContain("- Negative: 75.0% (3 of 4)");
});

test("lists the emotions and quotes the strongest messages of each kind", () => {
  const report = batchReport({ results: RESULTS, themes: null, timeline: null });

  expect(report).toContain("## Most common emotions\n\n- Annoyance: 2 messages\n- Love: 1 message");
  expect(report).toContain(
    [
      "## Most negative messages",
      "",
      '1. "Late parcel again" (negative 95.0%)',
      '2. "Parcel is late" (negative 80.0%)',
      '3. "My parcel never came" (negative 60.0%)',
    ].join("\n"),
  );
  expect(report).toContain('## Most positive messages\n\n1. "Love the phone" (positive 90.0%)');
});

test("leaves out the sections it has nothing to say in", () => {
  const report = batchReport({
    results: [result("It arrived", 0.2, 0.1)],
    themes: null,
    timeline: null,
  });

  expect(report.match(/^## .+$/gm)).toEqual(["## Split by top label"]);
  expect(report).toContain("1 message scored.");
});

test("describes each theme with its size, split and most typical message", () => {
  const themes = [{ members: [0, 2, 3] }];

  const report = batchReport({ results: RESULTS, themes, timeline: null });

  expect(report).toContain(
    [
      "## Themes",
      "",
      '1. **Parcel, late**: 3 messages, positive 0.0%, neutral 0.0%, negative 100.0%. Typical: "Parcel is late"',
      "",
      "3 of 4 messages fell into a theme.",
    ].join("\n"),
  );
});

test("says so when the messages were grouped and shared no theme", () => {
  const report = batchReport({ results: RESULTS, themes: [], timeline: null });

  expect(report).toContain("## Themes\n\n0 of 4 messages fell into a theme.");
});

test("tabulates the periods and names the worst one", () => {
  const timeline: Timeline = {
    period: "week",
    buckets: [
      { start: "2026-10-05", total: 1, counts: { positive: 1, neutral: 0, negative: 0 } },
      { start: "2026-10-12", total: 2, counts: { positive: 0, neutral: 0, negative: 2 } },
    ],
    undated: 1,
  };

  const report = batchReport({ results: RESULTS, themes: null, timeline });

  expect(report).toContain(
    [
      "## Over time",
      "",
      "| Week | Messages | Positive | Neutral | Negative |",
      "| --- | ---: | ---: | ---: | ---: |",
      "| 5 Oct | 1 | 1 | 0 | 0 |",
      "| 12 Oct | 2 | 0 | 0 | 2 |",
      "",
      "The largest negative share was in the week of 12 Oct: 2 of 2 (100.0%).",
      "1 message is left out of the table because the date could not be read.",
    ].join("\n"),
  );
});

test("keeps a message with a line break or a pipe on one line", () => {
  const report = batchReport({
    results: [result("Late | again\nand again", 0.02, 0.95)],
    themes: null,
    timeline: null,
  });

  expect(report).toContain('1. "Late \\| again and again" (negative 95.0%)');
});

test("tabulates the split of each group and names the most negative", () => {
  const breakdown = breakDown(RESULTS, {
    column: "team",
    values: ["Post | parcels", "Phones", "", "Phones"],
  });

  const report = batchReport({ results: RESULTS, themes: null, timeline: null, breakdown });

  expect(report).toContain(
    [
      "## By team",
      "",
      "| Team | Messages | Positive | Neutral | Negative |",
      "| --- | ---: | ---: | ---: | ---: |",
      "| Post \\| parcels | 1 | 0.0% | 0.0% | 100.0% |",
      "| Phones | 2 | 50.0% | 0.0% | 50.0% |",
      "",
      "The largest negative share was in Post | parcels: 1 of 1 (100.0%).",
      "1 message left out because the team was blank.",
    ].join("\n"),
  );
});

test("says how many messages may not be in English", () => {
  const foreign = result("Llegó tarde y nadie contestó mis correos", 0.04, 0.04);

  const report = batchReport({ results: [...RESULTS, foreign], themes: null, timeline: null });

  expect(report).toContain(
    "\n\n1 of 5 may not be in English, where the scores are close to a guess.\n\n## Split",
  );
});

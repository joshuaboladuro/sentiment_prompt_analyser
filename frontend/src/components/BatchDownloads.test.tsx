import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import type { BatchResult } from "@/analysis/batch";
import { parseCsv } from "@/analysis/csv";
import { BatchDownloads } from "./BatchDownloads";

const RESULTS: BatchResult[] = [
  {
    text: "Parcel is late",
    scores: { positive: 0.05, neutral: 0.15, negative: 0.8 },
    emotion: null,
  },
  {
    text: "Late parcel again",
    scores: { positive: 0.02, neutral: 0.03, negative: 0.95 },
    emotion: null,
  },
  {
    text: "My parcel never came",
    scores: { positive: 0.1, neutral: 0.3, negative: 0.6 },
    emotion: null,
  },
  {
    text: "Love the phone",
    scores: { positive: 0.9, neutral: 0.07, negative: 0.03 },
    emotion: null,
  },
];
const THEMES = [{ members: [0, 1, 2] }];

/** Collects what the buttons hand to the browser to save, as file name and contents. */
function catchDownloads(): { name: string; blob: Blob }[] {
  const saved: { name: string; blob: Blob }[] = [];
  let latest: Blob;
  URL.createObjectURL = (blob: Blob) => ((latest = blob), "blob:batch");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push({ name: this.download, blob: latest });
  });
  return saved;
}

afterEach(() => vi.restoreAllMocks());

test("downloads every row as a CSV with its theme", async () => {
  const saved = catchDownloads();
  render(
    <BatchDownloads results={RESULTS} days={null} columns={[]} themes={THEMES} timeline={null} />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Download results as CSV" }));

  expect(saved[0].name).toBe("sentiment-results.csv");
  const rows = parseCsv(await saved[0].blob.text());
  expect(rows).toHaveLength(5);
  expect(rows.map((row) => row.at(-1))).toEqual([
    "theme",
    "parcel, late",
    "parcel, late",
    "parcel, late",
    "",
  ]);
});

test("marks the CSV as UTF-8, so Excel shows accents and emoji", async () => {
  const saved = catchDownloads();
  render(
    <BatchDownloads results={RESULTS} days={null} columns={[]} themes={null} timeline={null} />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Download results as CSV" }));

  const start = new Uint8Array(await saved[0].blob.slice(0, 3).arrayBuffer());
  expect([...start]).toEqual([0xef, 0xbb, 0xbf]);
});

test("downloads the write up as a Markdown file", async () => {
  const saved = catchDownloads();
  render(
    <BatchDownloads results={RESULTS} days={null} columns={[]} themes={THEMES} timeline={null} />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Download report" }));

  expect(saved[0].name).toBe("sentiment-report.md");
  expect(saved[0].blob.type).toBe("text/markdown;charset=utf-8");
  const report = await saved[0].blob.text();
  expect(report).toContain("- Negative: 75.0% (3 of 4)");
  expect(report).toContain("1. **Parcel, late**: 3 messages");
});

test("copies the same write up to the clipboard", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.assign(navigator, { clipboard: { writeText } });
  render(
    <BatchDownloads results={RESULTS} days={null} columns={[]} themes={null} timeline={null} />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Copy report" }));

  expect(await screen.findByRole("button", { name: "Report copied" })).toBeTruthy();
  expect(writeText.mock.calls[0][0]).toMatch(/^# Sentiment report\n\n4 messages scored\./);
  expect(writeText.mock.calls[0][0]).not.toContain("## Themes");
});

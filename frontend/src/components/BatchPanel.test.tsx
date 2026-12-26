import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { MAX_MESSAGES } from "@/analysis/batch";
import { parseCsv } from "@/analysis/csv";
import { groupByMeaning } from "@/analysis/grouping";
import type { Emotion } from "@/analysis/emotions";
import type { Scores } from "@/analysis/types";
import { BatchPanel } from "./BatchPanel";

const POSITIVE: Scores = { positive: 0.9, neutral: 0.07, negative: 0.03 };
const NEGATIVE: Scores = { positive: 0.05, neutral: 0.15, negative: 0.8 };
const JOY: Emotion = { label: "joy", score: 0.7, detected: true };
const ANGER: Emotion = { label: "anger", score: 0.6, detected: true };

const noEmotions = async (texts: string[]) => texts.map(() => []);

function type(text: string) {
  fireEvent.change(screen.getByLabelText("Messages to analyse, one per line"), {
    target: { value: text },
  });
}

test("scores each line and shows the split by top label", async () => {
  const classify = vi.fn().mockResolvedValue([POSITIVE, NEGATIVE, POSITIVE, POSITIVE]);
  const readEmotions = vi.fn().mockResolvedValue([[JOY], [ANGER], [JOY], []]);
  render(
    <BatchPanel
      classify={classify}
      readEmotions={readEmotions}
      embed={vi.fn()}
      groupByMeaning={vi.fn()}
    />,
  );

  type("Loved it\nAwful\n\nGreat\nBrilliant");
  fireEvent.click(screen.getByRole("button", { name: "Analyse 4 messages" }));

  const results = await screen.findByRole("region", { name: "Batch results" });
  expect(classify).toHaveBeenCalledWith(["Loved it", "Awful", "Great", "Brilliant"]);
  expect(within(results).getByText("75.0%")).toBeTruthy();
  expect(within(results).getByText("3 of 4")).toBeTruthy();
  expect(within(results).getAllByRole("row")).toHaveLength(5);
  const common = within(results)
    .getAllByRole("listitem")
    .map((item) => item.textContent);
  expect(common).toEqual(["joy2", "anger1"]);
  expect(within(results).getByText("None clear")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Download results as CSV" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Group similar messages" })).toBeTruthy();
});

test("scores the made up examples in one press", async () => {
  const classify = vi.fn(async (texts: string[]) => texts.map(() => POSITIVE));
  render(
    <BatchPanel
      classify={classify}
      readEmotions={noEmotions}
      embed={vi.fn()}
      groupByMeaning={vi.fn()}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Use made up examples" }));

  const results = await screen.findByRole("region", { name: "Batch results" });
  expect(within(results).getByText("30 of 30")).toBeTruthy();
  expect(screen.getByRole("region", { name: "Split by column" })).toBeTruthy();
  expect(screen.getByRole("region", { name: "Over time" })).toBeTruthy();
});

test("loads the message column of an uploaded CSV and says which it read", async () => {
  render(
    <BatchPanel
      classify={vi.fn()}
      readEmotions={vi.fn()}
      embed={vi.fn()}
      groupByMeaning={vi.fn()}
    />,
  );
  const file = new File(["id,review,stars\n1,Loved it,5\n2,Awful,1\n"], "export.csv");

  fireEvent.change(screen.getByLabelText("Upload a .csv or .txt file"), {
    target: { files: [file] },
  });

  const note = await screen.findByText("Read 2 messages from the review column of export.csv.");
  expect(screen.getByRole("button", { name: "Analyse 2 messages" })).toBeTruthy();

  type("Loved it");
  expect(note.isConnected).toBe(false);
});

test("keeps what is in the box when an uploaded file is not text", async () => {
  render(
    <BatchPanel
      classify={vi.fn()}
      readEmotions={vi.fn()}
      embed={vi.fn()}
      groupByMeaning={vi.fn()}
    />,
  );
  type("Loved it");
  const file = new File([Uint8Array.of(0x50, 0x4b, 0x03, 0x04, 0x00)], "reviews.xlsx");

  fireEvent.change(screen.getByLabelText("Upload a .csv or .txt file"), {
    target: { files: [file] },
  });

  expect((await screen.findByRole("alert")).textContent).toContain("save it as a CSV");
  expect(screen.getByRole("button", { name: "Analyse 1 message" })).toBeTruthy();
});

test("charts the results over time when an uploaded CSV has dates", async () => {
  const classify = vi.fn().mockResolvedValue([POSITIVE, NEGATIVE]);
  const readEmotions = vi.fn().mockResolvedValue([[], []]);
  render(
    <BatchPanel
      classify={classify}
      readEmotions={readEmotions}
      embed={vi.fn()}
      groupByMeaning={vi.fn()}
    />,
  );
  const file = new File(["date,review\n2026-10-05,Loved it\n2026-10-06,Awful\n"], "dated.csv");

  fireEvent.change(screen.getByLabelText("Upload a .csv or .txt file"), {
    target: { files: [file] },
  });
  fireEvent.click(await screen.findByRole("button", { name: "Analyse 2 messages" }));

  const chart = await screen.findByRole("region", { name: "Over time" });
  expect(within(chart).getAllByRole("listitem")).toHaveLength(2);
  expect(within(chart).getByText(/6 Oct: 1 of 1 \(100.0%\)/)).toBeTruthy();
});

test("splits the results by a column of the uploaded CSV, and by another on request", async () => {
  const classify = vi.fn().mockResolvedValue([POSITIVE, NEGATIVE, POSITIVE, NEGATIVE]);
  render(
    <BatchPanel
      classify={classify}
      readEmotions={noEmotions}
      embed={vi.fn()}
      groupByMeaning={vi.fn()}
    />,
  );
  const rows = ["a,Mug,North", "b,Lamp,North", "c,Mug,South", "d,Lamp,South"];
  const file = new File([["review,product,region", ...rows].join("\n")], "sales.csv");
  fireEvent.change(screen.getByLabelText("Upload a .csv or .txt file"), {
    target: { files: [file] },
  });
  fireEvent.click(await screen.findByRole("button", { name: "Analyse 4 messages" }));

  const split = await screen.findByRole("region", { name: "Split by column" });
  const groups = () =>
    within(split)
      .getAllByRole("listitem")
      .map((item) => item.textContent);
  expect(groups()).toEqual([
    "Lamp2 messagesPositive 0.0%Neutral 0.0%Negative 100.0%",
    "Mug2 messagesPositive 100.0%Neutral 0.0%Negative 0.0%",
  ]);

  fireEvent.change(within(split).getByLabelText("Split by"), { target: { value: "region" } });

  expect(groups()).toEqual([
    "North2 messagesPositive 50.0%Neutral 0.0%Negative 50.0%",
    "South2 messagesPositive 50.0%Neutral 0.0%Negative 50.0%",
  ]);
});

test("keeps the dates in the download after the box is edited", async () => {
  const downloads: Blob[] = [];
  URL.createObjectURL = (blob: Blob) => (downloads.push(blob), "blob:results");
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  const classify = vi.fn().mockResolvedValue([POSITIVE, NEGATIVE]);
  const readEmotions = vi.fn().mockResolvedValue([[], []]);
  render(
    <BatchPanel
      classify={classify}
      readEmotions={readEmotions}
      embed={vi.fn()}
      groupByMeaning={vi.fn()}
    />,
  );
  const file = new File(["date,review\n2026-10-05,Loved it\n,Awful\n"], "dated.csv");
  fireEvent.change(screen.getByLabelText("Upload a .csv or .txt file"), {
    target: { files: [file] },
  });
  fireEvent.click(await screen.findByRole("button", { name: "Analyse 2 messages" }));
  await screen.findByRole("region", { name: "Batch results" });

  type("Something else");
  fireEvent.click(screen.getByRole("button", { name: "Download results as CSV" }));

  const [header, loved, awful] = parseCsv(await downloads[0].text());
  expect(header.at(-1)).toBe("date");
  expect([loved[0], loved.at(-1)]).toEqual(["Loved it", "2026-10-05"]);
  expect([awful[0], awful.at(-1)]).toEqual(["Awful", ""]);
});

test("draws no chart once the dated messages have been edited", async () => {
  const classify = vi.fn(async (texts: string[]) => texts.map(() => POSITIVE));
  render(
    <BatchPanel
      classify={classify}
      readEmotions={noEmotions}
      embed={vi.fn()}
      groupByMeaning={vi.fn()}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Use made up examples" }));
  await screen.findByRole("region", { name: "Over time" });
  type("Loved it");
  fireEvent.click(screen.getByRole("button", { name: "Analyse 1 message" }));

  await screen.findByText("1 of 1");
  expect(screen.queryByRole("region", { name: "Over time" })).toBeNull();
});

test("does not offer themes for a batch too small to have one", async () => {
  const classify = vi.fn().mockResolvedValue([POSITIVE, NEGATIVE]);
  const readEmotions = vi.fn().mockResolvedValue([[], []]);
  render(
    <BatchPanel
      classify={classify}
      readEmotions={readEmotions}
      embed={vi.fn()}
      groupByMeaning={vi.fn()}
    />,
  );

  type("Loved it\nAwful");
  fireEvent.click(screen.getByRole("button", { name: "Analyse 2 messages" }));

  await screen.findByRole("region", { name: "Batch results" });
  expect(screen.queryByRole("region", { name: "Themes" })).toBeNull();
});

test("forgets its themes when the batch is analysed again", async () => {
  const classify = vi.fn().mockResolvedValue([NEGATIVE, NEGATIVE, NEGATIVE]);
  const readEmotions = vi.fn().mockResolvedValue([[], [], []]);
  const embed = async (texts: string[]) => texts.map(() => [1, 0]);
  render(
    <BatchPanel
      classify={classify}
      readEmotions={readEmotions}
      embed={embed}
      groupByMeaning={async (embeddings) => groupByMeaning(embeddings)}
    />,
  );
  type("Parcel late\nLate parcel again\nMy parcel was late");
  fireEvent.click(screen.getByRole("button", { name: "Analyse 3 messages" }));
  fireEvent.click(await screen.findByRole("button", { name: "Group similar messages" }));
  await screen.findByText("late, parcel");

  fireEvent.click(screen.getByRole("button", { name: "Analyse 3 messages" }));

  expect(await screen.findByRole("button", { name: "Group similar messages" })).toBeTruthy();
  expect(screen.queryByText("late, parcel")).toBeNull();
});

/** A classifier that scores a chunk only when the test lets it, so a stop can land mid batch. */
function heldClassifier() {
  const releases: (() => void)[] = [];
  const classify = vi.fn(
    (texts: string[]) =>
      new Promise<Scores[]>((resolve) => releases.push(() => resolve(texts.map(() => POSITIVE)))),
  );
  return { classify, releaseChunk: () => releases.shift()?.() };
}

test("stops a long batch on request and keeps what was scored", async () => {
  const { classify, releaseChunk } = heldClassifier();
  render(
    <BatchPanel
      classify={classify}
      readEmotions={noEmotions}
      embed={vi.fn()}
      groupByMeaning={vi.fn()}
    />,
  );
  type(Array.from({ length: 60 }, (_, index) => `line ${index}`).join("\n"));
  fireEvent.click(screen.getByRole("button", { name: "Analyse 60 messages" }));

  const bar = await screen.findByRole("progressbar", { name: "Messages analysed" });
  expect(bar.getAttribute("aria-valuemax")).toBe("60");
  const box = screen.getByLabelText("Messages to analyse, one per line") as HTMLTextAreaElement;
  expect(box.readOnly).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Stop here" }));
  releaseChunk();

  const results = await screen.findByRole("region", { name: "Batch results" });
  expect(within(results).getByText("25 of 25")).toBeTruthy();
  expect(screen.getByText(/Stopped after 25 of 60 messages/)).toBeTruthy();
  expect(classify).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("progressbar")).toBeNull();
});

test("keeps the dates of the messages scored before a stop", async () => {
  const { classify, releaseChunk } = heldClassifier();
  render(
    <BatchPanel
      classify={classify}
      readEmotions={noEmotions}
      embed={vi.fn()}
      groupByMeaning={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Use made up examples" }));

  fireEvent.click(await screen.findByRole("button", { name: "Stop here" }));
  releaseChunk();

  await screen.findByText(/Stopped after 25 of 30 messages/);
  expect(screen.getByRole("region", { name: "Over time" })).toBeTruthy();
});

test("will not run with nothing to analyse", () => {
  render(
    <BatchPanel
      classify={vi.fn()}
      readEmotions={vi.fn()}
      embed={vi.fn()}
      groupByMeaning={vi.fn()}
    />,
  );

  const button = screen.getByRole("button", { name: "Analyse 0 messages" }) as HTMLButtonElement;
  expect(button.disabled).toBe(true);
});

test("explains the limit instead of running an oversized batch", () => {
  render(
    <BatchPanel
      classify={vi.fn()}
      readEmotions={vi.fn()}
      embed={vi.fn()}
      groupByMeaning={vi.fn()}
    />,
  );

  type(Array.from({ length: MAX_MESSAGES + 1 }, (_, index) => `line ${index}`).join("\n"));

  expect(screen.getByText(/The limit is 1000 at a time/)).toBeTruthy();
});

test("reports a failed batch", async () => {
  const classify = vi.fn().mockRejectedValue(new Error("model missing"));
  render(
    <BatchPanel
      classify={classify}
      readEmotions={vi.fn().mockResolvedValue([[]])}
      embed={vi.fn()}
      groupByMeaning={vi.fn()}
    />,
  );

  type("Loved it");
  fireEvent.click(screen.getByRole("button", { name: "Analyse 1 message" }));

  expect((await screen.findByRole("alert")).textContent).toBe("model missing");
});

test("counts the messages that are not in English", async () => {
  const classify = vi.fn(async (texts: string[]) => texts.map(() => POSITIVE));
  render(
    <BatchPanel
      classify={classify}
      readEmotions={noEmotions}
      embed={vi.fn()}
      groupByMeaning={vi.fn()}
    />,
  );

  type("Loved it\nLlegó tarde y nadie contestó mis correos");
  fireEvent.click(screen.getByRole("button", { name: "Analyse 2 messages" }));

  expect(await screen.findByText("1 of 2 messages may not be in English.")).toBeTruthy();
});

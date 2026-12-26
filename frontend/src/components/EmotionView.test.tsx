import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import type { Emotion } from "@/analysis/emotions";
import evaluation from "@/evals/emotions.json";
import { EmotionView } from "./EmotionView";

const READY = { phase: "ready" } as const;

const GRATEFUL: Emotion[] = [
  { label: "gratitude", score: 0.8694, detected: true },
  { label: "neutral", score: 0.95, detected: true },
  { label: "joy", score: 0.158, detected: false },
  { label: "relief", score: 0.149, detected: false },
  { label: "admiration", score: 0.091, detected: false },
  { label: "anger", score: 0.004, detected: false },
];

test("lists the four strongest emotions to one decimal place, without neutral", () => {
  render(<EmotionView emotions={GRATEFUL} status={READY} />);

  const rows = screen.getAllByRole("listitem").map((row) => row.textContent);
  expect(rows).toEqual(["gratitude86.9%", "joy15.8%", "relief14.9%", "admiration9.1%"]);
});

test("says so when no emotion reaches its threshold", () => {
  const flat = GRATEFUL.map((emotion) => ({ ...emotion, detected: false }));

  render(<EmotionView emotions={flat} status={READY} />);

  expect(screen.getByText("No clear emotion in this text. These are the closest.")).toBeTruthy();
});

test("shows download progress in megabytes while the emotion model loads", () => {
  const status = { phase: "loading", loadedBytes: 11_500_000, totalBytes: 23_700_000 } as const;

  render(<EmotionView emotions={null} status={status} />);

  expect(screen.getByText("Downloading the emotion model, 11.5 of 23.7 MB")).toBeTruthy();
});

test("says the emotions are being read once the model is ready", () => {
  render(<EmotionView emotions={null} status={READY} />);

  expect(screen.getByText("Reading emotions...")).toBeTruthy();
});

test("explains that the other scores still work when the emotion model fails", () => {
  render(<EmotionView emotions={null} status={{ phase: "error", message: "offline" }} />);

  expect(
    screen.getByText("The emotion model could not load. The scores above are not affected."),
  ).toBeTruthy();
});

test("says how often people agreed with the emotion on show", () => {
  render(<EmotionView emotions={GRATEFUL} status={READY} />);
  fireEvent.click(screen.getByRole("button"));

  const { agreed } = evaluation.byEmotion.find(({ label }) => label === "gratitude")!;
  expect(
    screen.getByText(new RegExp(`For gratitude it was ${(agreed * 100).toFixed(1)}%`)),
  ).toBeTruthy();
});

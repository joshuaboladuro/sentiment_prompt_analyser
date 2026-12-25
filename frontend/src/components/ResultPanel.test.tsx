import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import type { ModelStatus } from "@/analysis/client";
import { ResultPanel } from "./ResultPanel";

const READY: ModelStatus = { phase: "ready" };
const LOADING: ModelStatus = { phase: "loading", loadedBytes: 1, totalBytes: 2 };

test("invites the visitor to type when there is nothing to score", () => {
  render(<ResultPanel result={null} words={null} error={null} hasText={false} status={READY} />);

  expect(screen.getByText("Nothing to score yet")).toBeTruthy();
});

test("explains the wait when text was typed before the model loaded", () => {
  render(<ResultPanel result={null} words={null} error={null} hasText status={LOADING} />);

  expect(screen.getByText(/as soon as the model has loaded/)).toBeTruthy();
});

test("shows an analysis error instead of a stale result", () => {
  const overall = { text: "hi", scores: { positive: 0.5, neutral: 0.3, negative: 0.2 } };
  const result = { overall, sentences: [] };

  render(<ResultPanel result={result} words={null} error="model missing" hasText status={READY} />);

  expect(screen.getByRole("alert").textContent).toBe("model missing");
  expect(screen.queryByText("Positive")).toBeNull();
});

test("lists each sentence under the overall result", () => {
  const scores = { positive: 0.5, neutral: 0.3, negative: 0.2 };
  const result = {
    overall: { text: "One. Two.", scores },
    sentences: [
      { text: "One.", scores },
      { text: "Two.", scores },
    ],
  };

  render(<ResultPanel result={result} words={null} error={null} hasText status={READY} />);

  expect(screen.getByText("Sentence by sentence")).toBeTruthy();
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
});

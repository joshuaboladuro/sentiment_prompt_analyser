import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { expect, test } from "vitest";
import type { ModelStatus } from "@/analysis/client";
import { ResultPanel } from "./ResultPanel";

const READY: ModelStatus = { phase: "ready" };
const LOADING: ModelStatus = { phase: "loading", loadedBytes: 1, totalBytes: 2 };

function renderPanel(props: Partial<ComponentProps<typeof ResultPanel>>) {
  return render(
    <ResultPanel
      result={null}
      words={null}
      emotions={null}
      emotionStatus={READY}
      error={null}
      hasText={false}
      status={READY}
      {...props}
    />,
  );
}

test("invites the visitor to type when there is nothing to score", () => {
  renderPanel({});

  expect(screen.getByText("Nothing to score yet")).toBeTruthy();
});

test("explains the wait when text was typed before the model loaded", () => {
  renderPanel({ hasText: true, status: LOADING });

  expect(screen.getByText(/as soon as the model has loaded/)).toBeTruthy();
});

test("shows an analysis error instead of a stale result", () => {
  const overall = { text: "hi", scores: { positive: 0.5, neutral: 0.3, negative: 0.2 } };
  const result = { overall, sentences: [] };

  renderPanel({ result, error: "model missing", hasText: true });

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

  renderPanel({ result, hasText: true });

  expect(screen.getByText("Sentence by sentence")).toBeTruthy();
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
});

test("shows the emotions between the scores and the word view", () => {
  const overall = { text: "Thanks!", scores: { positive: 0.9, neutral: 0.07, negative: 0.03 } };
  const emotions = [{ label: "gratitude", score: 0.87, detected: true }];

  renderPanel({ result: { overall, sentences: [] }, emotions, hasText: true });

  const headings = screen.getAllByRole("heading").map((heading) => heading.textContent);
  expect(headings).toEqual(["Emotions", "What drove the score"]);
  expect(screen.getByText("gratitude")).toBeTruthy();
});

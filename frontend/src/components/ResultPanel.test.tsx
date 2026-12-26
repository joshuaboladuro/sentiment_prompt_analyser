import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { expect, test, vi } from "vitest";
import type { ModelStatus } from "@/analysis/client";
import { ResultPanel } from "./ResultPanel";

const READY: ModelStatus = { phase: "ready" };
const LOADING: ModelStatus = { phase: "loading", loadedBytes: 1, totalBytes: 2 };
const LABELS_NOT_REQUESTED = {
  requested: false,
  onRequest: () => {},
  readings: null,
  status: READY,
  onOwnLabels: () => {},
};

function renderPanel(props: Partial<ComponentProps<typeof ResultPanel>>) {
  return render(
    <ResultPanel
      result={null}
      emotions={null}
      emotionStatus={READY}
      labels={LABELS_NOT_REQUESTED}
      error={null}
      hasText={false}
      status={READY}
      onTryExample={() => {}}
      {...props}
    />,
  );
}

test("invites the visitor to type when there is nothing to score", () => {
  renderPanel({});

  expect(screen.getByText("Nothing to score yet")).toBeTruthy();
});

test("offers an example from the empty state", () => {
  const onTryExample = vi.fn();
  renderPanel({ onTryExample });

  fireEvent.click(screen.getByRole("button", { name: "Try an example" }));

  expect(onTryExample).toHaveBeenCalledOnce();
});

test("explains the wait when text was typed before the model loaded", () => {
  renderPanel({ hasText: true, status: LOADING });

  expect(screen.getByText(/as soon as the model has loaded/)).toBeTruthy();
});

test("keeps the text and points at the retry when the model did not load", () => {
  renderPanel({ hasText: true, status: { phase: "error", message: "network" }, error: "network" });

  expect(screen.getByText("The model did not load")).toBeTruthy();
  expect(screen.queryByText("network")).toBeNull();
});

test("shows an analysis error instead of a stale result", () => {
  const overall = { text: "hi", scores: { positive: 0.5, neutral: 0.3, negative: 0.2 } };
  const result = { overall, sentences: [] };

  renderPanel({ result, error: "model missing", hasText: true });

  expect(screen.getByRole("alert").textContent).toBe("model missing");
  expect(screen.queryByText("Positive")).toBeNull();
});

test("shows the summary, emotions, then the labels under the scores", () => {
  const overall = { text: "Thanks!", scores: { positive: 0.9, neutral: 0.07, negative: 0.03 } };
  const emotions = [{ label: "gratitude", score: 0.87, detected: true }];

  renderPanel({ result: { overall, sentences: [] }, emotions, hasText: true });

  const headings = screen.getAllByRole("heading").map((heading) => heading.textContent);
  expect(headings).toEqual(["Emotions", "Intent, topic and tone"]);
  expect(screen.getByRole("region", { name: "In short" }).textContent).toContain(
    "Reads positive at 90.0%. The clearest emotion is gratitude at 87.0%.",
  );
});

test("flags a message whose sentences pull in opposite directions", () => {
  const liked = { positive: 0.9, neutral: 0.07, negative: 0.03 };
  const disliked = { positive: 0.02, neutral: 0.08, negative: 0.9 };
  const result = {
    overall: { text: "Late. Lovely.", scores: liked },
    sentences: [
      { text: "Late.", scores: disliked },
      { text: "Lovely.", scores: liked },
    ],
  };

  renderPanel({ result, hasText: true });

  expect(screen.getByText("Mixed message.")).toBeTruthy();
});

test("warns that a message in another language is not scored reliably", () => {
  const scores = { positive: 0.03, neutral: 0.92, negative: 0.05 };
  const overall = { text: "C'est vraiment nul, je ne reviendrai jamais.", scores };

  renderPanel({ result: { overall, sentences: [] }, hasText: true });

  expect(screen.getByText("This may not be in English.")).toBeTruthy();
});

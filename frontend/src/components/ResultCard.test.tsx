import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ResultCard } from "./ResultCard";
import { SETTLE_MS } from "./usePointed";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

const settle = () => act(() => vi.advanceTimersByTime(SETTLE_MS));

test("makes the top label stand out and shows all three scores to one decimal place", () => {
  const scores = { positive: 0.0176, neutral: 0.0701, negative: 0.9123 };

  render(<ResultCard result={{ text: "Awful", scores }} />);

  expect(screen.getByText("Negative").parentElement?.className).toContain("font-semibold");
  expect(screen.getByText("91.2%")).toBeTruthy();
  expect(screen.getByText("7.0%")).toBeTruthy();
  expect(screen.getByText("1.8%")).toBeTruthy();
});

/** Shows a mixed result and gives back a count of the shares that are stepping back. */
function renderMixed() {
  const scores = { positive: 0.2, neutral: 0.3, negative: 0.5 };
  const { container } = render(<ResultCard result={{ text: "Mixed", scores }} />);
  return () => container.querySelectorAll('circle[opacity="0.3"]').length;
}
const row = (label: string) => screen.getByText(label).parentElement!;

test("resting on a share picks it out on the ring until the pointer leaves", () => {
  const faded = renderMixed();

  fireEvent.pointerEnter(row("Positive"));
  settle();
  expect(faded()).toBe(2);

  fireEvent.pointerLeave(row("Positive"));
  settle();
  expect(faded()).toBe(0);
});

test("sweeping across the shares changes nothing", () => {
  const faded = renderMixed();

  for (let sweep = 0; sweep < 10; sweep++) {
    for (const label of ["Positive", "Neutral", "Negative"]) {
      fireEvent.pointerEnter(row(label));
      act(() => vi.advanceTimersByTime(SETTLE_MS / 2));
      expect(faded()).toBe(0);
      fireEvent.pointerLeave(row(label));
    }
  }
});

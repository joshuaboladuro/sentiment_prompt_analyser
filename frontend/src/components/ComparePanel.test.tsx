import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Scores } from "@/analysis/types";
import { DEBOUNCE_MS } from "@/analysis/useLiveSentiment";
import { ComparePanel } from "./ComparePanel";

const BLUNT: Scores = { positive: 0.05, neutral: 0.15, negative: 0.8 };
const POLITE: Scores = { positive: 0.6, neutral: 0.3, negative: 0.1 };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test("asks for two versions until both have a score", () => {
  render(<ComparePanel classify={vi.fn()} />);

  expect(screen.getByText(/Write two versions/)).toBeTruthy();
});

test("shows the change in points between the two versions", async () => {
  const classify = vi.fn(async ([text]: string[]) => [text.includes("please") ? POLITE : BLUNT]);
  render(<ComparePanel classify={classify} />);

  fireEvent.change(screen.getByLabelText("First version"), { target: { value: "Fix this now" } });
  fireEvent.change(screen.getByLabelText("Second version"), {
    target: { value: "Could you fix this please" },
  });
  await act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS));

  const rows = within(screen.getByRole("table")).getAllByRole("row");
  expect(rows.map((row) => row.textContent)).toEqual([
    "LabelFirstSecondChange in points",
    "Positive5.0%60.0%+55.0",
    "Neutral15.0%30.0%+15.0",
    "Negative80.0%10.0%\u221270.0",
  ]);
});

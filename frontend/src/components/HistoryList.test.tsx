import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { HistoryList } from "./HistoryList";

const HISTORY = [
  { text: "Loved it", scores: { positive: 0.9, neutral: 0.07, negative: 0.03 } },
  { text: "Awful", scores: { positive: 0.05, neutral: 0.15, negative: 0.8 } },
];

test("lists recent results with their top label and brings one back when picked", () => {
  const onPick = vi.fn();
  render(<HistoryList history={HISTORY} onPick={onPick} onClear={vi.fn()} />);

  expect(screen.getByText("Positive 90.0%")).toBeTruthy();
  fireEvent.click(screen.getByText("Awful"));

  expect(onPick).toHaveBeenCalledWith("Awful");
});

test("offers to clear the history", () => {
  const onClear = vi.fn();
  render(<HistoryList history={HISTORY} onPick={vi.fn()} onClear={onClear} />);

  fireEvent.click(screen.getByRole("button", { name: "Clear history" }));

  expect(onClear).toHaveBeenCalledOnce();
});

test("shows nothing before there is any history", () => {
  const { container } = render(<HistoryList history={[]} onPick={vi.fn()} onClear={vi.fn()} />);

  expect(container.innerHTML).toBe("");
});

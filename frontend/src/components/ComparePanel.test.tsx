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

const NEVER = () => new Promise<number[][]>(() => {});

async function typeBothVersions() {
  fireEvent.change(screen.getByLabelText("First version"), { target: { value: "Fix this now" } });
  fireEvent.change(screen.getByLabelText("Second version"), {
    target: { value: "Could you fix this please" },
  });
  await act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS));
}

function classifyByPoliteness([text]: string[]) {
  return Promise.resolve([text.includes("please") ? POLITE : BLUNT]);
}

test("asks for two versions until both have a score", () => {
  render(<ComparePanel classify={vi.fn()} embed={NEVER} />);

  expect(screen.getByText(/Write two versions/)).toBeTruthy();
});

test("shows the change in points between the two versions", async () => {
  render(<ComparePanel classify={classifyByPoliteness} embed={NEVER} />);

  await typeBothVersions();

  const rows = within(screen.getByRole("table")).getAllByRole("row");
  expect(rows.map((row) => row.textContent)).toEqual([
    "LabelFirstSecondChange in points",
    "Positive5.0%60.0%+55.0",
    "Neutral15.0%30.0%+15.0",
    "Negative80.0%10.0%\u221270.0",
  ]);
});

test("sums the change up in a sentence and says how much of the meaning was kept", async () => {
  const embed = vi.fn().mockResolvedValue([
    [1, 0],
    [0.6, 0.8],
  ]);
  render(<ComparePanel classify={classifyByPoliteness} embed={embed} />);

  await typeBothVersions();

  const difference = screen.getByRole("region", { name: "Difference" });
  expect(difference.textContent).toContain(
    "The second version reads 55.0 points more positive and 70.0 points less negative, which moves it from negative to positive.",
  );
  expect(difference.textContent).toContain("Meaning kept: 0.600");
});

test("swaps the two versions over", () => {
  render(<ComparePanel classify={vi.fn()} embed={NEVER} />);
  const first = screen.getByLabelText("First version") as HTMLTextAreaElement;
  const second = screen.getByLabelText("Second version") as HTMLTextAreaElement;
  fireEvent.change(first, { target: { value: "Fix this now" } });

  fireEvent.click(screen.getByRole("button", { name: "Swap the two versions" }));

  expect(first.value).toBe("");
  expect(second.value).toBe("Fix this now");
});

test("fills in an example pair on request", () => {
  render(<ComparePanel classify={vi.fn()} embed={NEVER} />);

  fireEvent.click(screen.getByRole("button", { name: "Try an example pair" }));

  expect((screen.getByLabelText("First version") as HTMLTextAreaElement).value).not.toBe("");
  expect((screen.getByLabelText("Second version") as HTMLTextAreaElement).value).not.toBe("");
});

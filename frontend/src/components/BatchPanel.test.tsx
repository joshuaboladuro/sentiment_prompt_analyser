import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { MAX_MESSAGES } from "@/analysis/batch";
import type { Scores } from "@/analysis/types";
import { BatchPanel } from "./BatchPanel";

const POSITIVE: Scores = { positive: 0.9, neutral: 0.07, negative: 0.03 };
const NEGATIVE: Scores = { positive: 0.05, neutral: 0.15, negative: 0.8 };

function type(text: string) {
  fireEvent.change(screen.getByLabelText("Messages to analyse, one per line"), {
    target: { value: text },
  });
}

test("scores each line and shows the split by top label", async () => {
  const classify = vi.fn().mockResolvedValue([POSITIVE, NEGATIVE, POSITIVE, POSITIVE]);
  render(<BatchPanel classify={classify} />);

  type("Loved it\nAwful\n\nGreat\nBrilliant");
  fireEvent.click(screen.getByRole("button", { name: "Analyse 4 messages" }));

  const results = await screen.findByRole("region", { name: "Batch results" });
  expect(classify).toHaveBeenCalledWith(["Loved it", "Awful", "Great", "Brilliant"]);
  expect(within(results).getByText("75.0%")).toBeTruthy();
  expect(within(results).getByText("3 of 4")).toBeTruthy();
  expect(within(results).getAllByRole("row")).toHaveLength(5);
  expect(screen.getByRole("button", { name: "Download results as CSV" })).toBeTruthy();
});

test("will not run with nothing to analyse", () => {
  render(<BatchPanel classify={vi.fn()} />);

  const button = screen.getByRole("button", { name: "Analyse 0 messages" }) as HTMLButtonElement;
  expect(button.disabled).toBe(true);
});

test("explains the limit instead of running an oversized batch", () => {
  render(<BatchPanel classify={vi.fn()} />);

  type(Array.from({ length: MAX_MESSAGES + 1 }, (_, index) => `line ${index}`).join("\n"));

  expect(screen.getByText(/The limit is 1000 at a time/)).toBeTruthy();
});

test("reports a failed batch", async () => {
  const classify = vi.fn().mockRejectedValue(new Error("model missing"));
  render(<BatchPanel classify={classify} />);

  type("Loved it");
  fireEvent.click(screen.getByRole("button", { name: "Analyse 1 message" }));

  expect((await screen.findByRole("alert")).textContent).toBe("model missing");
});

import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import type { Timeline } from "@/analysis/timeline";
import { OverTime, worstPeriodLine } from "./OverTime";

const WEEKS: Timeline = {
  period: "week",
  buckets: [
    { start: "2026-10-05", total: 4, counts: { positive: 3, neutral: 1, negative: 0 } },
    { start: "2026-10-12", total: 0, counts: { positive: 0, neutral: 0, negative: 0 } },
    { start: "2026-10-19", total: 3, counts: { positive: 1, neutral: 0, negative: 2 } },
  ],
  undated: 1,
};

test("draws one bar per period and describes each in words", () => {
  render(<OverTime timeline={WEEKS} />);

  const chart = screen.getByRole("region", { name: "Over time" });
  const bars = within(chart).getAllByRole("listitem");
  expect(bars).toHaveLength(3);
  expect(
    within(bars[0]).getByText(/the week of 5 Oct: 4 messages, 3 positive, 1 neutral, 0 negative/),
  ).toBeTruthy();
  expect(within(bars[1]).getByText("the week of 12 Oct: no messages")).toBeTruthy();
  expect(within(chart).getByText("Over time, week by week")).toBeTruthy();
});

test("names the period with the largest negative share and counts what was left out", () => {
  render(<OverTime timeline={WEEKS} />);

  expect(
    screen.getByText("The largest negative share was in the week of 19 Oct: 2 of 3 (66.7%)."),
  ).toBeTruthy();
  expect(screen.getByText(/1 message is left out because the date could not be read/)).toBeTruthy();
});

test("says so when nothing read negative", () => {
  const calm: Timeline = { period: "day", buckets: WEEKS.buckets.slice(0, 2), undated: 0 };

  expect(worstPeriodLine(calm)).toBeNull();
  render(<OverTime timeline={calm} />);
  expect(screen.getByText("No message read negative in any period.")).toBeTruthy();
});

test("says which colour stands for which label", () => {
  render(<OverTime timeline={WEEKS} />);

  const chart = screen.getByRole("region", { name: "Over time" });
  for (const name of ["Positive", "Neutral", "Negative"]) {
    expect(within(chart).getByText(name)).toBeTruthy();
  }
});

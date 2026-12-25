import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import type { SearchHit } from "@/analysis/search";
import type { Scores } from "@/analysis/types";
import { SearchMatches } from "./SearchMatches";

const NEGATIVE: Scores = { positive: 0.02, neutral: 0.08, negative: 0.9 };
const POSITIVE: Scores = { positive: 0.95, neutral: 0.04, negative: 0.01 };

const MATCHES: SearchHit[] = [
  { text: "Parcel is late", similarity: 0.7 },
  { text: "Still waiting", similarity: 0.5 },
  { text: "Arrived early", similarity: 0.4 },
];

function renderMatches(matches: SearchHit[], scores: [string, Scores][], onMinimum = vi.fn()) {
  render(
    <SearchMatches
      matches={matches}
      total={12}
      minimum={0.3}
      onMinimum={onMinimum}
      scores={new Map(scores)}
    />,
  );
  return onMinimum;
}

test("counts the matches and splits them by top label", () => {
  renderMatches(MATCHES, [
    ["Parcel is late", NEGATIVE],
    ["Still waiting", NEGATIVE],
    ["Arrived early", POSITIVE],
  ]);

  const summary = screen.getByRole("region", { name: "Matches" }).textContent;
  expect(summary).toContain("3 of 12 messages at 0.30 or closer");
  expect(summary).toContain("Positive33.3%1 of 3");
  expect(summary).toContain("Neutral0.0%0 of 3");
  expect(summary).toContain("Negative66.7%2 of 3");
});

test("waits for every match to be scored before showing a split", () => {
  renderMatches(MATCHES, [["Parcel is late", NEGATIVE]]);

  expect(screen.getByText("Scoring the matches...")).toBeTruthy();
  expect(screen.queryByText("Negative")).toBeNull();
});

test("says so when nothing is close enough", () => {
  renderMatches([], []);

  expect(screen.getByText(/Nothing is that close/)).toBeTruthy();
});

test("reports a new line when the slider moves", () => {
  const onMinimum = renderMatches(MATCHES, []);

  fireEvent.change(screen.getByLabelText(/Count as a match from/), { target: { value: "0.45" } });

  expect(onMinimum).toHaveBeenCalledWith(0.45);
});

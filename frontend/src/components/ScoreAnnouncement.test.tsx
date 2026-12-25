import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { ScoreAnnouncement, spokenScores } from "./ScoreAnnouncement";

const RESULT = {
  text: "Thanks, that was quick",
  scores: { positive: 0.8081, neutral: 0.0832, negative: 0.1087 },
};

test("says the top label first, then all three scores to one decimal", () => {
  expect(spokenScores(RESULT)).toBe(
    "Overall Positive. Positive 80.8%, Neutral 8.3%, Negative 10.9%.",
  );
});

test("the status line is there before any result, so the first one is announced", () => {
  const { rerender } = render(<ScoreAnnouncement result={null} />);
  expect(screen.getByRole("status").textContent).toBe("");

  rerender(<ScoreAnnouncement result={RESULT} />);
  expect(screen.getByRole("status").textContent).toContain("Overall Positive");
});

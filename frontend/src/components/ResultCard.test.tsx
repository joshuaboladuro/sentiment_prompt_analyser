import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { ResultCard } from "./ResultCard";

test("shows the top label and all three scores to one decimal place", () => {
  const scores = { positive: 0.9123, neutral: 0.0701, negative: 0.0176 };

  render(<ResultCard result={{ text: "Great work", scores }} />);

  expect(screen.getAllByText("Positive")).toHaveLength(2);
  expect(screen.getByText("91.2%")).toBeTruthy();
  expect(screen.getByText("7.0%")).toBeTruthy();
  expect(screen.getByText("1.8%")).toBeTruthy();
  expect(screen.getByText(/Great work/)).toBeTruthy();
});

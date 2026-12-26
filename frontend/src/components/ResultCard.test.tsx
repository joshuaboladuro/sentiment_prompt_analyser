import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { ResultCard } from "./ResultCard";

test("makes the top label stand out and shows all three scores to one decimal place", () => {
  const scores = { positive: 0.0176, neutral: 0.0701, negative: 0.9123 };

  render(<ResultCard result={{ text: "Awful", scores }} />);

  expect(screen.getByText("Negative").parentElement?.className).toContain("font-semibold");
  expect(screen.getByText("91.2%")).toBeTruthy();
  expect(screen.getByText("7.0%")).toBeTruthy();
  expect(screen.getByText("1.8%")).toBeTruthy();
});

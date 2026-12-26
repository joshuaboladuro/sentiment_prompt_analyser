import { fireEvent, render, screen } from "@testing-library/react";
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

test("pointing at a share picks it out on the ring until the pointer leaves", () => {
  const scores = { positive: 0.2, neutral: 0.3, negative: 0.5 };
  const { container } = render(<ResultCard result={{ text: "Mixed", scores }} />);
  const faded = () => container.querySelectorAll('circle[opacity="0.3"]').length;
  const row = screen.getByText("Positive").parentElement!;

  fireEvent.pointerEnter(row);
  expect(faded()).toBe(2);

  fireEvent.pointerLeave(row);
  expect(faded()).toBe(0);
});

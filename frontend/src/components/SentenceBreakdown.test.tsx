import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { SentenceBreakdown } from "./SentenceBreakdown";

test("shows each sentence with its own top label and exact score", () => {
  const sentences = [
    { text: "Loved the food.", scores: { positive: 0.901, neutral: 0.08, negative: 0.019 } },
    { text: "Hated the queue.", scores: { positive: 0.02, neutral: 0.1, negative: 0.88 } },
  ];

  render(<SentenceBreakdown sentences={sentences} />);

  expect(screen.getByText("Loved the food.")).toBeTruthy();
  expect(screen.getByText("Positive 90.1%")).toBeTruthy();
  expect(screen.getByText("Hated the queue.")).toBeTruthy();
  expect(screen.getByText("Negative 88.0%")).toBeTruthy();
});

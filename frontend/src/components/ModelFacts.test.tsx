import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import metrics from "../../public/models/sentiment/metrics.json";
import { ModelFacts } from "./ModelFacts";

test("shows the measured figures from the file written when the model was scored", () => {
  render(<ModelFacts />);

  expect(screen.getByText(`${(metrics.accuracy * 100).toFixed(1)}%`)).toBeTruthy();
  expect(screen.getByText(`${(metrics.macro_recall * 100).toFixed(1)}%`)).toBeTruthy();
  expect(screen.getByText(`${metrics.size_mb} MB`)).toBeTruthy();
  expect(screen.getByText("12,284 test tweets")).toBeTruthy();
});

test("says the scores are only meant for English", () => {
  render(<ModelFacts />);

  expect(screen.getByText(/scores for other languages are not reliable/)).toBeTruthy();
});

import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import metrics from "../../public/models/sentiment/metrics.json";
import { EVALS } from "./evalList";
import { EvalsView } from "./EvalsView";

test("opens on the sentiment test, with its figures from the file the scoring script writes", () => {
  render(<EvalsView />);

  expect(screen.getByRole("button", { pressed: true }).textContent).toContain(
    `${(metrics.accuracy * 100).toFixed(1)}%`,
  );
  expect(screen.getByRole("heading", { name: "Does it read the right sentiment?" })).toBeTruthy();
  expect(screen.getByText(/scores for other languages are not reliable/)).toBeTruthy();
});

test("shows one detail at a time, a different one for every figure", () => {
  render(<EvalsView />);

  const headings = EVALS.map(({ name }) => {
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${name}`) }));
    return screen.getByRole("heading", { level: 2 }).textContent;
  });
  expect(new Set(headings).size).toBe(EVALS.length);
});

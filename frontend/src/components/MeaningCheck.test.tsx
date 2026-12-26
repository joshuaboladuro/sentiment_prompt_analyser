import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import results from "@/evals/meaning.json";
import { MeaningCheck } from "./MeaningCheck";

test("gives the ratings out of 5 and how often opposites look close", () => {
  render(<MeaningCheck />);

  const looksClose = `${(results.opposite.looksClose * 100).toFixed(1)}%`;
  expect(screen.getByText(/Its blind spot is opposites/).textContent).toContain(looksClose);
  expect(screen.getByText("0.8 or more")).toBeTruthy();
  expect(screen.getByText("Under 0.4")).toBeTruthy();
  expect(screen.getByText(results.byCloseness[0].rating.toFixed(1))).toBeTruthy();
});

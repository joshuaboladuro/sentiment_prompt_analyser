import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import results from "@/evals/grounding.json";
import { GroundingCheck } from "./GroundingCheck";
import { percent } from "./ShareList";

test("shows how often the model admitted a gap, for each kind of question", () => {
  render(<GroundingCheck />);

  const [{ answerable, tricky, elsewhere }] = results.runs;
  for (const { declined } of [answerable, tricky, elsewhere]) {
    expect(screen.getAllByText(percent(declined)).length).toBeGreaterThan(0);
  }
  expect(screen.getByText(percent(answerable.right))).toBeTruthy();
});

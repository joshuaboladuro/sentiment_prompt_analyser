import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { INTENT } from "@/analysis/labels";
import results from "@/evals/intent.json";
import { IntentCheck } from "./IntentCheck";

test("shows a figure for every intent that was tested", () => {
  render(<IntentCheck />);

  for (const { name, right } of results.sets) {
    expect(screen.getByText(name).parentElement?.textContent).toContain(
      `${(right * 100).toFixed(1)}%`,
    );
  }
});

test("was measured with the intents the app offers now", () => {
  expect(results.labels).toEqual(INTENT.labels);
});

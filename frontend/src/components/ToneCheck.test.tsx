import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { TONE } from "@/analysis/labels";
import results from "@/evals/tone.json";
import { ToneCheck } from "./ToneCheck";

test("shows a figure for every tone that was tested", () => {
  render(<ToneCheck />);

  for (const { name, right } of results.sets) {
    expect(screen.getByText(name).parentElement?.textContent).toContain(
      `${(right * 100).toFixed(1)}%`,
    );
  }
});

test("was measured with the tones the app offers now", () => {
  expect(results.labels).toEqual(TONE.labels);
});

import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import results from "@/evals/backed.json";
import { BackedCheck } from "./BackedCheck";

test("shows what was caught beside the false alarms, for both ways of counting", () => {
  render(<BackedCheck />);

  for (const { caught, falseAlarms } of [results.byWords, results.byMeaning]) {
    for (const share of [caught, falseAlarms]) {
      expect(screen.getByText(`${(share * 100).toFixed(1)}%`)).toBeTruthy();
    }
  }
  expect(screen.getByText(new RegExp(`${results.madeUp} sentences people had`))).toBeTruthy();
});

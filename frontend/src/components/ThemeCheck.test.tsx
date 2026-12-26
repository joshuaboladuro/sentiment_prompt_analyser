import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { ThemeCheck } from "./ThemeCheck";
import results from "@/evals/themes.json";

test("shows the saved figures for both ways of splitting a batch", () => {
  render(<ThemeCheck />);

  for (const { chosenLine, oneLine } of [
    results.anySubjects,
    results.oneSubject,
    results.oneBank,
  ]) {
    for (const { togetherAndRight } of [chosenLine, oneLine]) {
      const figure = `${(togetherAndRight * 100).toFixed(1)}%`;
      expect(screen.getAllByText(figure).length).toBeGreaterThan(0);
    }
  }
});

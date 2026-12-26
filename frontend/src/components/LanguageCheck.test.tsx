import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import results from "@/evals/english.json";
import { LanguageCheck } from "./LanguageCheck";

test("names the languages it finds hardest, worst first", () => {
  render(<LanguageCheck />);

  const lowest = Math.min(...Object.values(results.byLanguage).map(({ flagged }) => flagged));
  const [first] = screen.getAllByRole("term");
  expect(first.textContent).toBe("Dutch");
  expect(first.parentElement?.textContent).toContain(`${(lowest * 100).toFixed(1)}%`);
});

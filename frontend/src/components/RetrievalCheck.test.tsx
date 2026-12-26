import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import results from "@/evals/retrieval.json";
import { RetrievalCheck } from "./RetrievalCheck";

test("shows the saved figures for both ways of searching, with the size of the test", () => {
  render(<RetrievalCheck />);

  for (const { recall } of [results.oneDocument.meaningAndWords, results.oneDocument.meaningOnly]) {
    for (const share of recall) {
      expect(screen.getAllByText(`${(share * 100).toFixed(1)}%`).length).toBeGreaterThan(0);
    }
  }
  const questions = results.oneDocument.questions.toLocaleString("en-GB");
  expect(screen.getByText(new RegExp(`${questions} questions`))).toBeTruthy();
});

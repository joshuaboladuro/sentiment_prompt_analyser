import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { TextDetail } from "./TextDetail";

const SCORES = { positive: 0.5, neutral: 0.3, negative: 0.2 };

test("lists each sentence under the word view", () => {
  const sentences = [
    { text: "One.", scores: SCORES },
    { text: "Two.", scores: SCORES },
  ];

  render(<TextDetail words={null} sentences={sentences} />);

  const headings = screen.getAllByRole("heading").map((heading) => heading.textContent);
  expect(headings).toEqual(["What drove the score", "Sentence by sentence"]);
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
});

test("leaves the sentence list out of a message with a single sentence", () => {
  render(<TextDetail words={null} sentences={[]} />);

  expect(screen.queryByText("Sentence by sentence")).toBeNull();
});

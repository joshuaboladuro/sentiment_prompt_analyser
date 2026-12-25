import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import type { WordImpact } from "@/analysis/wordImpact";
import { WordImpactView } from "./WordImpactView";

const WORDS: WordImpact[] = [
  { text: "The", isWord: true, impact: 0.002 },
  { text: " ", isWord: false, impact: null },
  { text: "food", isWord: true, impact: 0.031 },
  { text: " ", isWord: false, impact: null },
  { text: "was", isWord: true, impact: -0.004 },
  { text: " ", isWord: false, impact: null },
  { text: "awful", isWord: true, impact: -0.642 },
];

test("lists the strongest words with signed points and leaves out noise", () => {
  render(<WordImpactView words={WORDS} />);

  const rows = screen.getAllByRole("listitem").map((row) => row.textContent);
  expect(rows).toEqual([
    "awful\u221264.2 points towards negative",
    "food+3.1 points towards positive",
  ]);
});

test("tints the strongest word most and keeps every word of the text", () => {
  const { container } = render(<WordImpactView words={WORDS} />);

  const awful = screen.getByTitle("\u221264.2 points towards negative");
  const food = screen.getByTitle("+3.1 points towards positive");
  expect(awful.style.background).toBe("rgba(239, 68, 68, 0.5)");
  expect(food.style.background).toBe("rgba(16, 185, 129, 0.02)");
  expect(container.querySelector("p")?.textContent).toBe("The food was awful");
});

test("renders nothing when no word could be measured", () => {
  const { container } = render(
    <WordImpactView words={[{ text: "Brilliant", isWord: true, impact: null }]} />,
  );

  expect(container.innerHTML).toBe("");
});

test("says the words are being measured while the answer is on its way", () => {
  render(<WordImpactView words={null} />);

  expect(screen.getByText("Measuring each word...")).toBeTruthy();
});

test("explains what a point is, since one word can move the score by more than 100", () => {
  render(<WordImpactView words={[{ text: "broke", isWord: true, impact: -1.35 }]} />);

  expect(screen.getByText(/Points are the change in positive minus negative/)).toBeTruthy();
});

import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import type { WordImpact } from "@/analysis/wordImpact";
import { WordImpactView } from "./WordImpactView";

const REST = { positive: 0.1, neutral: 0.2, negative: 0.7 };
const WITHOUT_AWFUL = { positive: 0.412, neutral: 0.5, negative: 0.088 };
const WORDS: WordImpact[] = [
  { text: "The", isWord: true, impact: 0.002, without: REST },
  { text: " ", isWord: false, impact: null, without: null },
  { text: "food", isWord: true, impact: 0.031, without: REST },
  { text: " ", isWord: false, impact: null, without: null },
  { text: "was", isWord: true, impact: -0.004, without: REST },
  { text: " ", isWord: false, impact: null, without: null },
  { text: "awful", isWord: true, impact: -0.642, without: WITHOUT_AWFUL },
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
    <WordImpactView words={[{ text: "Brilliant", isWord: true, impact: null, without: null }]} />,
  );

  expect(container.innerHTML).toBe("");
});

test("says the words are being measured while the answer is on its way", () => {
  render(<WordImpactView words={null} />);

  expect(screen.getByText("Measuring each word...")).toBeTruthy();
});

test("explains what a point is, since one word can move the score by more than 100", () => {
  render(
    <WordImpactView words={[{ text: "broke", isWord: true, impact: -1.35, without: REST }]} />,
  );

  expect(screen.getByText(/Points are the change in positive minus negative/)).toBeTruthy();
});

test("shows the scores without a word when it is picked, and hides them when picked again", () => {
  render(<WordImpactView words={WORDS} />);
  const awful = screen.getByRole("button", { name: "awful" });

  fireEvent.click(awful);
  expect(screen.getByRole("status").textContent).toBe(
    "Without awful: Positive 41.2%, Neutral 50.0%, Negative 8.8%",
  );

  fireEvent.click(awful);
  expect(screen.queryByRole("status")).toBeNull();
});

test("drops the pick when the text is measured again", () => {
  const { rerender } = render(<WordImpactView words={WORDS} />);
  fireEvent.click(screen.getByRole("button", { name: "awful" }));

  rerender(<WordImpactView words={WORDS.map((word) => ({ ...word }))} />);

  expect(screen.queryByRole("status")).toBeNull();
});

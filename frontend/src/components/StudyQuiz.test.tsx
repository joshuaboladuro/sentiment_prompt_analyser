import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { HARDER_QUESTIONS } from "@/study/harder";
import { QUESTIONS, missedBy } from "@/study/study";
import { StudyQuiz } from "./StudyQuiz";

/** The question on show, found by its text. */
function shown() {
  const index = QUESTIONS.findIndex(({ text }) => screen.queryByText(text));
  const { options, answer } = QUESTIONS[index];
  return { index, options, rightOption: options["ABC".indexOf(answer)] };
}

test("opens with the question the most models got wrong", () => {
  render(<StudyQuiz />);

  const most = Math.max(...QUESTIONS.map((_, index) => missedBy(index).length));
  expect(missedBy(shown().index)).toHaveLength(most);
});

test("a right pick counts and names the models that missed it", () => {
  render(<StudyQuiz />);
  const { index, rightOption } = shown();

  fireEvent.click(screen.getByRole("button", { name: rightOption }));

  expect(screen.getByText(/1 right so far/)).toBeTruthy();
  expect(screen.getByText(new RegExp(`Right\\..*${missedBy(index)[0]}`))).toBeTruthy();
});

test("a wrong pick shows the answer, and a second pick changes nothing", () => {
  render(<StudyQuiz />);
  const { options, rightOption } = shown();
  const wrong = options.find((option) => option !== rightOption)!;

  fireEvent.click(screen.getByRole("button", { name: wrong }));
  fireEvent.click(screen.getByRole("button", { name: rightOption }));

  expect(screen.getByText(/Not quite/)).toBeTruthy();
  expect(screen.getByText(/0 right so far/)).toBeTruthy();
});

test("moves on to another question", () => {
  render(<StudyQuiz />);
  const first = shown();

  fireEvent.click(screen.getByRole("button", { name: first.rightOption }));
  fireEvent.click(screen.getByRole("button", { name: "Next question" }));

  expect(shown().index).not.toBe(first.index);
  expect(screen.getByText(/Question 2 of/)).toBeTruthy();
});

test("switches to the harder questions and starts the count again", () => {
  render(<StudyQuiz />);
  fireEvent.click(screen.getByRole("button", { name: shown().rightOption }));

  fireEvent.click(screen.getByRole("button", { name: "Harder ones" }));

  expect(HARDER_QUESTIONS.some(({ text }) => screen.queryByText(text))).toBe(true);
  expect(screen.getByText(`Question 1 of ${HARDER_QUESTIONS.length}, 0 right so far`)).toBeTruthy();
});

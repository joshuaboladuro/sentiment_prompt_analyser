import { render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import repeats from "@/study/repeats.json";
import { scoreRepeats } from "@/study/repeats";
import { QUESTIONS } from "@/study/study";
import { StudyRepeats } from "./StudyRepeats";

test("shows every run on the scale and the range they cover", () => {
  render(<StudyRepeats />);

  const lowest = Math.min(...repeats.right);
  const highest = Math.max(...repeats.right);
  expect(screen.getByText(new RegExp(`ran from ${lowest} to ${highest}`))).toBeTruthy();

  const marks = within(screen.getByRole("list")).getAllByRole("listitem");
  expect(marks).toHaveLength(highest - lowest + 1);
  const runs = marks.map((mark) => Number(mark.textContent!.match(/: (\d+) runs/)![1]));
  expect(runs.reduce((total, count) => total + count, 0)).toBe(repeats.right.length);
});

test("has saved figures that match the saved letters", () => {
  const answers = QUESTIONS.map(({ answer }) => answer);
  const { right, changed } = repeats;
  expect(scoreRepeats(repeats.letters, answers)).toEqual({ right, changed });
});

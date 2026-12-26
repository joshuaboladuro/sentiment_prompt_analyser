import { expect, test } from "vitest";
import {
  HARDER_QUESTIONS,
  HARDER_SKILLS,
  harderMissedBy,
  markAnswers,
  moveOptions,
  NEVER_RIGHT,
  ORDERS,
  SMALL_MODEL_SCORES,
} from "./harder";
import modelList from "./harder/models.json";
import results from "./harder/results.json";
import { LETTERS, QUESTIONS, SKILLS } from "./study";

const rightOption = ({ options, answer }: { options: string[]; answer: string }) =>
  options[LETTERS.indexOf(answer)];

test("covers the study's skills evenly, with none of its texts", () => {
  expect(HARDER_SKILLS).toEqual(SKILLS);
  for (const skill of HARDER_SKILLS) {
    expect(HARDER_QUESTIONS.filter((question) => question.skill === skill)).toHaveLength(6);
  }
  const texts = QUESTIONS.map(({ text }) => text);
  expect(HARDER_QUESTIONS.filter(({ text }) => texts.includes(text))).toEqual([]);
});

test("gives every question three options and spreads the answers evenly", () => {
  for (const { options } of HARDER_QUESTIONS) expect(new Set(options).size).toBe(3);
  for (const letter of LETTERS) {
    expect(HARDER_QUESTIONS.filter(({ answer }) => answer === letter)).toHaveLength(16);
  }
});

test("moving the options keeps the right one and gives it every letter in turn", () => {
  for (const question of HARDER_QUESTIONS) {
    const moved = ORDERS.map((by) => moveOptions(question, by));
    expect(new Set(moved.map(rightOption))).toEqual(new Set([rightOption(question)]));
    expect(new Set(moved.map(({ answer }) => answer)).size).toBe(3);
  }
});

test("a model that always says A gets a third right and nothing every time", () => {
  const letters = ORDERS.map(() => "A".repeat(HARDER_QUESTIONS.length));

  const { right, bySkill, rightEveryTime } = markAnswers(letters, HARDER_QUESTIONS, HARDER_SKILLS);

  expect(right).toBeCloseTo(1 / 3);
  for (const share of bySkill) expect(share).toBeCloseTo(1 / 3);
  expect(rightEveryTime).toBe(0);
});

test("has a full run for every model on the list", () => {
  expect(results.runs.map(({ model }) => model).sort()).toEqual(
    modelList.map(({ id }) => id).sort(),
  );
  for (const { letters } of results.runs) {
    expect(letters).toHaveLength(ORDERS.length);
    for (const run of letters) expect(run).toMatch(/^[ABC-]{48}$/);
  }
});

test("ranks the best score first", () => {
  const scores = SMALL_MODEL_SCORES.map(({ right }) => right);
  expect(scores).toEqual([...scores].sort((a, b) => b - a));
});

test("names only models that missed a question as it is shown", () => {
  const missed = HARDER_QUESTIONS.reduce(
    (total, _, index) => total + harderMissedBy(index).length,
    0,
  );
  const wrong = results.runs.flatMap(({ letters }) =>
    HARDER_QUESTIONS.filter(({ answer }, index) => letters[0][index] !== answer),
  );
  expect(missed).toBe(wrong.length);
});

test("counts a question as never right only when every model missed it", () => {
  expect(NEVER_RIGHT.length).toBeGreaterThan(0);
  for (const question of NEVER_RIGHT) {
    expect(harderMissedBy(HARDER_QUESTIONS.indexOf(question))).toHaveLength(results.runs.length);
  }
});

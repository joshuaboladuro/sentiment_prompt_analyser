import { expect, test } from "vitest";
import { MODELS } from "@/agent/models";
import modelList from "./models.json";
import results from "./results.json";
import { LETTERS, QUESTIONS, QUESTIONS_PER_SKILL, SCORES, SKILLS, median, missedBy } from "./study";

test("asks the same number of questions for every skill", () => {
  for (const skill of SKILLS) {
    expect(QUESTIONS.filter((question) => question.skill === skill)).toHaveLength(
      QUESTIONS_PER_SKILL,
    );
  }
});

test("gives every question three options and a valid answer", () => {
  for (const { options, answer } of QUESTIONS) {
    expect(new Set(options).size).toBe(3);
    expect(LETTERS).toContain(answer);
  }
});

test("has a full run for every model on the list", () => {
  expect(results.runs.map((run) => run.model).sort()).toEqual(modelList.map(({ id }) => id).sort());
  for (const run of results.runs) {
    expect(run.letters).toMatch(/^[ABC-]+$/);
    for (const { length } of [run.letters, run.milliseconds, run.inputTokens, run.outputTokens]) {
      expect(length).toBe(QUESTIONS.length);
    }
  }
});

test("lists the same prices as the lab", () => {
  for (const model of MODELS) expect(modelList).toContainEqual(model);
});

test("counts each wrong answer once across the table and the questions", () => {
  const fromTable = SCORES.reduce((total, { right }) => total + QUESTIONS.length - right, 0);
  const fromQuestions = QUESTIONS.reduce((total, _, index) => total + missedBy(index).length, 0);

  expect(fromTable).toBeGreaterThan(0);
  expect(fromQuestions).toBe(fromTable);
});

test("ranks the best score first", () => {
  const scores = SCORES.map(({ right }) => right);
  expect(scores).toEqual([...scores].sort((a, b) => b - a));
});

test("takes the middle of the times", () => {
  expect(median([9, 1, 2])).toBe(2);
  expect(median([1, 10, 3, 2])).toBe(2.5);
});

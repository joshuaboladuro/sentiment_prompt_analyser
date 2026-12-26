import { costInDollars, type Model } from "@/agent/models";
import modelList from "./models.json";
import questionList from "./questions.json";
import results from "./results.json";

export interface Question {
  skill: string;
  text: string;
  question: string;
  options: string[];
  answer: string;
}

export interface Score {
  model: Model;
  right: number;
  /** How many of each skill's questions the model got right, in the order of SKILLS. */
  bySkill: number[];
  medianMilliseconds: number;
  /** The average cost of one answer. */
  dollars: number;
}

export const LETTERS = ["A", "B", "C"];
export const QUESTIONS: Question[] = questionList;
export const SKILLS = [...new Set(QUESTIONS.map((question) => question.skill))];
export const QUESTIONS_PER_SKILL = QUESTIONS.length / SKILLS.length;
export const RAN_ON = results.ranOn;

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
const isRight = (letters: string, index: number) => letters[index] === QUESTIONS[index].answer;

function scoreRun(run: (typeof results.runs)[number]): Score {
  const model = modelList.find(({ id }) => id === run.model);
  if (!model) throw new Error(`The study has results for ${run.model}, which is not on its list.`);
  const bySkill = SKILLS.map(
    (skill) =>
      QUESTIONS.filter((question, index) => question.skill === skill && isRight(run.letters, index))
        .length,
  );
  const tokens = { input: sum(run.inputTokens), output: sum(run.outputTokens) };
  return {
    model,
    right: sum(bySkill),
    bySkill,
    medianMilliseconds: median(run.milliseconds),
    dollars: costInDollars(model, tokens) / QUESTIONS.length,
  };
}

/** Every model's result, best first. Models with the same score are ordered by cost. */
export const SCORES = results.runs
  .map(scoreRun)
  .sort((a, b) => b.right - a.right || a.dollars - b.dollars);

/** The names of the models that got a question wrong, by its place in QUESTIONS. */
export function missedBy(index: number): string[] {
  return SCORES.filter(({ model }) => {
    const run = results.runs.find((candidate) => candidate.model === model.id);
    return run && !isRight(run.letters, index);
  }).map(({ model }) => model.name);
}

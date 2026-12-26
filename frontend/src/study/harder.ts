import modelList from "./harder/models.json";
import questionList from "./harder/questions.json";
import results from "./harder/results.json";
import { LETTERS, type Question } from "./study";

export interface SmallModel {
  id: string;
  name: string;
  maker: string;
  /** Where the 4 bit file came from on Hugging Face. */
  file: string;
  gigabytes: number;
}

export interface SmallModelScore {
  model: SmallModel;
  /** The share of all its answers that were right, from 0 to 1. */
  right: number;
  /** The same share for each skill, in the order of HARDER_SKILLS. */
  bySkill: number[];
  /** How many questions it got right whichever order the options came in. */
  rightEveryTime: number;
}

export const HARDER_QUESTIONS: Question[] = questionList;
export const HARDER_SKILLS = [...new Set(HARDER_QUESTIONS.map(({ skill }) => skill))];
export const HARDER_RAN_ON = results.ranOn;
/** Each question is asked once with every option in first place. */
export const ORDERS = LETTERS.map((_, moved) => moved);

/** The same question with its options moved up, so the right answer has another letter. */
export function moveOptions(question: Question, moved: number): Question {
  const { options, answer } = question;
  const place = (LETTERS.indexOf(answer) - moved + options.length) % options.length;
  return {
    ...question,
    options: [...options.slice(moved), ...options.slice(0, moved)],
    answer: LETTERS[place],
  };
}

/** Marks one model from its letters, which come as one string for each order of the options. */
export function markAnswers(letters: string[], questions: Question[], skills: string[]) {
  const timesRight = questions.map(
    (question, index) =>
      letters.filter((run, moved) => run[index] === moveOptions(question, moved).answer).length,
  );
  const shareRight = (times: number[]) =>
    times.reduce((total, count) => total + count, 0) / (times.length * letters.length);
  return {
    right: shareRight(timesRight),
    bySkill: skills.map((skill) =>
      shareRight(timesRight.filter((_, index) => questions[index].skill === skill)),
    ),
    rightEveryTime: timesRight.filter((times) => times === letters.length).length,
  };
}

export const SMALL_MODEL_SCORES: SmallModelScore[] = results.runs
  .map(({ model: id, letters }) => {
    const model = modelList.find((candidate) => candidate.id === id);
    if (!model) throw new Error(`There are results for ${id}, which is not on the list.`);
    return { model, ...markAnswers(letters, HARDER_QUESTIONS, HARDER_SKILLS) };
  })
  .sort((a, b) => b.right - a.right);

/** The questions that no model got right, in any order of the options. */
export const NEVER_RIGHT = HARDER_QUESTIONS.filter((question, index) =>
  results.runs.every(({ letters }) =>
    letters.every((run, moved) => run[index] !== moveOptions(question, moved).answer),
  ),
);

/** The models that got a question wrong with its options in the order they are written. */
export function harderMissedBy(index: number): string[] {
  return SMALL_MODEL_SCORES.filter(({ model }) => {
    const run = results.runs.find((candidate) => candidate.model === model.id);
    return run && run.letters[0][index] !== HARDER_QUESTIONS[index].answer;
  }).map(({ model }) => model.name);
}

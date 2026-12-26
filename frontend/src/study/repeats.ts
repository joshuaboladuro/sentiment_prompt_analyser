export interface RepeatScore {
  /** Questions right in each run, in the order the runs were made. */
  right: number[];
  /** Questions that got more than one letter across the runs. */
  changed: number;
}

/** Compares the letters one model gave to the same questions, run after run. */
export function scoreRepeats(runs: string[], answers: string[]): RepeatScore {
  const right = runs.map((letters) => answers.filter((answer, i) => letters[i] === answer).length);
  const changed = answers.filter((_, i) => new Set(runs.map((letters) => letters[i])).size > 1);
  return { right, changed: changed.length };
}

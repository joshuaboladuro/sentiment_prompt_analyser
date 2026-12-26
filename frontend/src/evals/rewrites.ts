import type { Scores } from "@/analysis/types";
import { rounded } from "./rounded";

/** The rewrite the chat ended on for one message. */
export interface Rewrite {
  before: Scores;
  after: Scores;
  /** Cosine similarity of the two versions. */
  closeness: number;
  /** How likely it is that one version follows from the other, from 0 to 1. */
  sameClaim: number;
  /** Whether the model gave another wording than the one it had measured, so the app measured it again. */
  changed: boolean;
}

const average = (values: number[]) =>
  rounded(values.reduce((sum, value) => sum + value, 0) / values.length);

const share = <T>(items: T[], passes: (item: T) => boolean) =>
  rounded(items.filter(passes).length / items.length);

/** How well a model made negative messages kinder. Null stands for a message it never measured a rewrite of. */
export function scoreRewrites(attempts: (Rewrite | null)[], sameFrom: number) {
  const rewrites = attempts.filter((attempt) => attempt !== null);
  const kinder = ({ before, after }: Rewrite) => after.negative < before.negative;
  const keepsPoint = ({ sameClaim }: Rewrite) => sameClaim >= sameFrom;
  return {
    messages: attempts.length,
    measured: rewrites.length,
    changed: share(rewrites, ({ changed }) => changed),
    kinder: share(rewrites, kinder),
    keptPoint: share(rewrites, keepsPoint),
    kinderAndKept: share(rewrites, (rewrite) => kinder(rewrite) && keepsPoint(rewrite)),
    negativeBefore: average(rewrites.map(({ before }) => before.negative)),
    negativeAfter: average(rewrites.map(({ after }) => after.negative)),
    closeness: average(rewrites.map(({ closeness }) => closeness)),
  };
}

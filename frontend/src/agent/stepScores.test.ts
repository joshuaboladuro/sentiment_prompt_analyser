import { expect, test } from "vitest";
import { toTenths } from "@/analysis/percent";
import type { Scores } from "@/analysis/types";
import { stepScores } from "./stepScores";
import { describeComparison, describeScores, describeSentences } from "./toolResults";

const BEFORE: Scores = { positive: 0.05, neutral: 0.377, negative: 0.573 };
const AFTER: Scores = { positive: 1 / 3, neutral: 1 / 3, negative: 1 / 3 };

test("reads back the scores of one text exactly as they were written", () => {
  const [{ version, scores }] = stepScores(describeScores(AFTER));

  expect(version).toBeNull();
  expect(toTenths(scores)).toEqual({ positive: 334, neutral: 333, negative: 333 });
});

test("reads both versions of a comparison and nothing else in it", () => {
  const read = stepScores(
    describeComparison(
      { text: "It is late.", scores: BEFORE },
      { text: "It is on its way.", scores: AFTER },
      { closeness: 0.8, samePoint: 0.9 },
    ),
  );

  expect(read.map(({ version }) => version)).toEqual(["Before", "After"]);
  expect(toTenths(read[0].scores)).toEqual(toTenths(BEFORE));
});

test("finds nothing in results that do not score a whole text", () => {
  expect(stepScores(describeSentences([{ text: "Slow.", scores: BEFORE }]))).toEqual([]);
  expect(stepScores("The tool could not run: model missing")).toEqual([]);
});

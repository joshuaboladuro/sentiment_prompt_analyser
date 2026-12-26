import repeats from "@/study/repeats.json";
import { QUESTIONS } from "@/study/study";
import { EvalDetail } from "./EvalDetail";
import { HIGHEST, LOWEST, RepeatSpread } from "./RepeatSpread";

/** Shows how much of a study score is chance, from the file the repeat script writes. */
export function RepeatsCheck() {
  return (
    <EvalDetail
      title="How much of a study score is chance?"
      finding={
        <>
          {repeats.name} answered the same {QUESTIONS.length} questions {repeats.right.length} times
          and got from {LOWEST} to {HIGHEST} right. {repeats.changed} questions got a different
          answer at least once, so a gap of a few marks between two models can be luck.
        </>
      }
      note={
        <>
          One small open model, shrunk to 4 bits and run at a temperature of {repeats.temperature}.
          Another model may move more or less.
        </>
      }
    >
      <h3 className="text-xs font-medium text-ink">Runs that ended on each score</h3>
      <RepeatSpread />
    </EvalDetail>
  );
}

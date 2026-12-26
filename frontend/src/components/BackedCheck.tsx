import type { FlagScore } from "@/evals/backed";
import results from "@/evals/backed.json";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const { byWords, byMeaning } = results;

const count = (value: number) => value.toLocaleString("en-GB");

const toShares = ({ caught, falseAlarms }: FlagScore): [string, number][] => [
  ["Made up, flagged", caught],
  ["Sound, flagged", falseAlarms],
];

/** Shows how far to trust the backed count in the Model lab, from the file the eval script writes. */
export function BackedCheck() {
  return (
    <EvalDetail
      title="Does it notice a made up sentence?"
      finding={
        <>
          The Model lab flags a sentence when under half of its words are in the passages, or it
          gives a number they do not. That caught {percent(byWords.caught)} of the{" "}
          {count(results.madeUp)} sentences people had marked as made up. It also flagged{" "}
          {percent(byWords.falseAlarms)} of the sound ones, so a flag means look again, not wrong.
        </>
      }
      note={
        <>
          Checked on RAGTruth, a public set where people marked what language models added to their
          sources: {count(results.answers)} answers from {results.models} models, all from 2023.
          Newer models may slip in other ways.
        </>
      }
    >
      <ShareList name="Shared words, as the lab counts" shares={toShares(byWords)} />
      <ShareList name="Closeness in meaning" shares={toShares(byMeaning)} faded />
      <p className="text-xs text-muted">
        {count(results.sentences)} sentences. Only {percent(results.madeUp / results.sentences)}{" "}
        were made up, so {percent(byWords.rightWhenFlagged)} of the flagged ones were.
      </p>
    </EvalDetail>
  );
}

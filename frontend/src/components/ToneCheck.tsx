import results from "@/evals/tone.json";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const byTone = results.sets.toSorted((a, b) => b.right - a.right);
const [easiest] = byTone;
const hardest = byTone[byTone.length - 1];

/** Shows how often the zero shot model picks the right tone, from the file the eval script writes. */
export function ToneCheck() {
  return (
    <EvalDetail
      title="Does it hear the right tone?"
      finding={
        <>
          Averaged over three kinds of comment it picked the right one of {results.labels.length}{" "}
          tones {percent(results.right)} of the time. It rarely misses an {easiest.name} one, at{" "}
          {percent(easiest.right)}. But it called {percent(hardest.mistakenFor?.share ?? 0)} of the
          plain ones {hardest.mistakenFor?.label}, so treat that word as a hint.
        </>
      }
      note={
        <>
          Checked on {results.texts.toLocaleString("en-GB")} Reddit comments that people had marked
          only as anger, only as excitement or as neutral. Urgent and friendly have not been
          measured.
        </>
      }
    >
      <ShareList name="Right, by tone" shares={byTone.map(({ name, right }) => [name, right])} />
    </EvalDetail>
  );
}

import { LOOKS_CLOSE } from "@/evals/meaning";
import results from "@/evals/meaning.json";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const { byCloseness, opposite, samePoint } = results;

const TOP_RATING = 5;

const count = (value: number) => value.toLocaleString("en-GB");

const ratings = byCloseness.map(({ from, rating }, index): [string, number] => [
  from > 0 ? `${from.toFixed(1)} or more` : `Under ${byCloseness[index - 1].from.toFixed(1)}`,
  rating / TOP_RATING,
]);

/** Shows how far to trust the "close in meaning" figure, from the file the eval script writes. */
export function MeaningCheck() {
  return (
    <EvalDetail
      title="Is close in meaning what people would say?"
      finding={
        <>
          People scored {count(results.pairs)} pairs of sentences from 0 to 5 for how alike they
          are, and the figure in Compare follows them at {results.correlation.toFixed(2)}, where 1
          is the same order. Its blind spot is opposites: {percent(opposite.looksClose)} of the
          sentences that contradict each other still reached {LOOKS_CLOSE.toFixed(1)}. So Compare
          points out a word like &quot;not&quot; that only one version has, and can check that both
          make the same point.
        </>
      }
      note={
        <>
          Checked on the STS benchmark, and for opposites on {count(opposite.pairs)} pairs from
          SICK. Many of those opposites were made by adding &quot;not&quot;, so the note will miss
          more of the ones people really write, like hot and cold.
        </>
      }
    >
      <ShareList
        name="How alike people found them, out of 5"
        shares={ratings}
        format={(share) => (share * TOP_RATING).toFixed(1)}
      />
      <ShareList
        name="Pairs that get the note"
        shares={[
          ["Opposites", opposite.noted],
          ["Same point", samePoint.noted],
        ]}
      />
    </EvalDetail>
  );
}

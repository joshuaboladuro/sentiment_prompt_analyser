import results from "@/evals/claim.json";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const { opposites, doubleNegatives, rewrites } = results;

const count = (value: number) => value.toLocaleString("en-GB");

/** Shows how well Compare notices a reversal, from the file the eval script writes. */
export function SamePointCheck() {
  return (
    <EvalDetail
      title="Does it notice when a rewrite says the opposite?"
      finding={
        <>
          Closeness in meaning does not. Sentences turned into their opposite averaged{" "}
          {opposites.closeness.averageWhenOpposite.toFixed(3)}, against{" "}
          {opposites.closeness.averageWhenSame.toFixed(3)} for a paraphrase. The same point check in
          Compare caught {percent(opposites.claim.caught)} of {count(opposites.opposite)} opposites
          and wrongly questioned {percent(opposites.claim.falseAlarms)} of the paraphrases.
        </>
      }
      note={
        <>
          Checked on {count(opposites.pairs)} pairs from CANNOT and{" "}
          {count(doubleNegatives.questions)} double negatives from SemAntoNeg. A change of tone is
          harder: it also questioned {percent(rewrites.flagged)} of {count(rewrites.pairs)} polite
          rewrites from ParaDetox that people said keep the point.
        </>
      }
    >
      <ShareList
        name="Same point check"
        shares={[
          ["Told apart", opposites.claim.toldApart],
          ["Double negative", doubleNegatives.claim],
        ]}
      />
      <ShareList
        name="Closeness in meaning"
        shares={[
          ["Told apart", opposites.closeness.toldApart],
          ["Double negative", doubleNegatives.closeness],
        ]}
        faded
      />
      <p className="text-xs text-muted">
        Told apart: how often a paraphrase scores above an opposite, where a guess gets half. Double
        negative: picking the one sentence of three that agrees, where a guess gets a third.
      </p>
    </EvalDetail>
  );
}

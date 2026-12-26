import { ENOUGH_NAMED } from "@/evals/emotions";
import results from "@/evals/emotions.json";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const { all, found, byEmotion, byThresholdAlone } = results;

const SHOWN = 4;
const MODEL_CARD_URL =
  "https://huggingface.co/SamLowe/all-MiniLM-L6-v2-go_emotions-classifier-onnx";

const compared = byEmotion.filter(({ named }) => named >= ENOUGH_NAMED);
const toShares = (emotions: typeof byEmotion) =>
  emotions.map(({ label, agreed }): [string, number] => [label, agreed]);

/** Shows how often people agree with the emotion the page names, from the file the eval script writes. */
export function EmotionCheck() {
  return (
    <EvalDetail
      title="Do people see the same emotion?"
      finding={
        <>
          The page named an emotion for {all.named.toLocaleString("en-GB")} of{" "}
          {results.texts.toLocaleString("en-GB")} comments, and people had picked the same one for{" "}
          {percent(all.agreed)} of those. It only names one that beats no emotion, which raised that
          from {percent(byThresholdAlone.agreed)}. The cost is that it stays quiet more often: it
          gave the right one for {percent(found)} of the comments people saw an emotion in.
        </>
      }
      note={
        <>
          Checked on the GoEmotions test set, Reddit comments that people gave one or more of 28
          labels. They often disagree with each other too. The{" "}
          <a
            href={MODEL_CARD_URL}
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-ink"
          >
            model
          </a>{" "}
          is by Sam Lowe. Its macro F1 here is {results.macroF1.toFixed(3)}.
        </>
      }
    >
      <ShareList name="Agreed most" shares={toShares(compared.slice(0, SHOWN))} />
      <ShareList name="Agreed least" shares={toShares(compared.slice(-SHOWN))} faded />
      <p className="text-xs text-muted">
        Out of the {compared.length} emotions it named at least {ENOUGH_NAMED} times.
      </p>
    </EvalDetail>
  );
}

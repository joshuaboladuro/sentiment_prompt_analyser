import { ENOUGH_NAMED } from "@/evals/emotions";
import results from "@/evals/emotions.json";
import { percent, ShareList } from "./ShareList";

const { all, whenPeopleSawOne, byEmotion } = results;

const SHOWN = 4;
const MODEL_CARD_URL =
  "https://huggingface.co/SamLowe/all-MiniLM-L6-v2-go_emotions-classifier-onnx";

const compared = byEmotion.filter(({ named }) => named >= ENOUGH_NAMED);
const toShares = (emotions: typeof byEmotion) =>
  emotions.map(({ label, agreed }): [string, number] => [label, agreed]);

/** Shows how often people agree with the emotion the page names, from the file the eval script writes. */
export function EmotionCheck() {
  return (
    <section className="mt-6 grid gap-x-10 gap-y-4 border-t border-line pt-6 lg:grid-cols-2">
      <div>
        <h2 className="text-sm font-medium text-ink">Do people see the same emotion?</h2>
        <p className="mt-2 text-sm text-soft">
          The page named an emotion for {all.named.toLocaleString("en-GB")} of{" "}
          {results.texts.toLocaleString("en-GB")} comments, and people had picked the same one for{" "}
          {percent(all.agreed)} of those. Where people saw any emotion at all, it was{" "}
          {percent(whenPeopleSawOne.agreed)}.
        </p>
        <p className="mt-2 text-xs text-muted">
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
        </p>
      </div>
      <div className="space-y-4">
        <ShareList name="Agreed most" shares={toShares(compared.slice(0, SHOWN))} />
        <ShareList name="Agreed least" shares={toShares(compared.slice(-SHOWN))} faded />
        <p className="text-xs text-muted">
          Out of the {compared.length} emotions it named at least {ENOUGH_NAMED} times.
        </p>
      </div>
    </section>
  );
}

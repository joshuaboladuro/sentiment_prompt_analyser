import { HARDER_QUESTIONS, NEVER_RIGHT, ORDERS, SMALL_MODEL_SCORES } from "@/study/harder";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const best = SMALL_MODEL_SCORES[0];
const worst = SMALL_MODEL_SCORES[SMALL_MODEL_SCORES.length - 1];

/** Shows how models that fit on a laptop do on the harder half of the language study. */
export function HarderCheck() {
  return (
    <EvalDetail
      title="How do small models do on harder questions?"
      finding={
        <>
          {SMALL_MODEL_SCORES.length} open models that fit on a laptop got from{" "}
          {percent(worst.right)} to {percent(best.right)} right. {NEVER_RIGHT.length} of the{" "}
          {HARDER_QUESTIONS.length} questions beat every one of them every time.
        </>
      }
      note={
        <>
          Written for this project, and each asked {ORDERS.length} times with the options in a
          different order. Guessing would score about 33.3%. The models were shrunk to about 4 bits.
          The Study tab has the marks for each skill, and you can try the questions there.
        </>
      }
    >
      <ShareList
        name="Answers right"
        shares={SMALL_MODEL_SCORES.map(({ model, right }) => [model.name, right])}
      />
    </EvalDetail>
  );
}

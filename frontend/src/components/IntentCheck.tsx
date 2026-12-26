import results from "@/evals/intent.json";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const byIntent = results.byIntent.toSorted((a, b) => b.right - a.right);
const [easiest] = byIntent;
const hardest = byIntent[byIntent.length - 1];

/** Shows how often the zero shot model picks the right intent, from the file the eval script writes. */
export function IntentCheck() {
  return (
    <EvalDetail
      title="Does it see what a message is for?"
      finding={
        <>
          Averaged over six kinds of text it picked the right one of {results.labels.length} intents{" "}
          {percent(results.right)} of the time. It was best at spotting a {easiest.intent}, at{" "}
          {percent(easiest.right)}, and worst at a {hardest.intent}, at {percent(hardest.right)},
          which it most often took for a {hardest.mistakenFor?.label}.
        </>
      }
      note={
        <>
          Checked on {results.texts.toLocaleString("en-GB")} public texts that people had already
          sorted: letters to a consumer watchdog, lines of conversation, forum posts, hotel reviews
          and Reddit comments. The conversations have one group for requests and suggestions, so
          either counts there. Announcements have not been measured.
        </>
      }
    >
      <ShareList
        name="Right, by intent"
        shares={byIntent.map(({ intent, right }) => [intent, right])}
      />
    </EvalDetail>
  );
}

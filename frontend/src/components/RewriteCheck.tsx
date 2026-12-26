import results from "@/evals/rewrites.json";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

/** Shows how well the chat makes a message kinder, from the file the eval script writes. */
export function RewriteCheck() {
  const { messages, model } = results;
  return (
    <EvalDetail
      title="Is a kinder rewrite really kinder, and still the same message?"
      finding={
        <>
          {percent(results.kinder)} of its rewrites read as less negative, and the average fell from{" "}
          {percent(results.negativeBefore)} negative to {percent(results.negativeAfter)}. The point
          is harder to keep: only {percent(results.keptPoint)} passed the same point check, so read
          a rewrite before you send it. For {percent(results.changed)} the model gave other words
          than the ones it had measured, so the chat now measures the version in the answer too.
        </>
      }
      note={
        <>
          Checked with {model}, a small open model run at 4 bits on an ordinary processor, on{" "}
          {messages} Reddit comments that people had marked as disappointed or annoyed. The chat
          starts with a larger model, which has not been measured. The same point check is strict
          and questions one fair polite rewrite in ten.
        </>
      }
    >
      <ShareList
        name="Rewrites"
        shares={[
          ["Kinder", results.kinder],
          ["Same point", results.keptPoint],
          ["Both", results.kinderAndKept],
        ]}
      />
      <ShareList
        name="Average negative share"
        shares={[
          ["Before", results.negativeBefore],
          ["After", results.negativeAfter],
        ]}
        faded
      />
    </EvalDetail>
  );
}

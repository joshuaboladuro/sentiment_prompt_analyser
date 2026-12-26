import results from "@/evals/grounding.json";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const [{ name, answerable, tricky, elsewhere }] = results.runs;

/** Shows whether a small model admits when the passages hold no answer, from the file the eval script writes. */
export function GroundingCheck() {
  return (
    <EvalDetail
      title="Does a model say when your text has no answer?"
      finding={
        <>
          {name} got the lab&apos;s own prompt and passages. Asked about something the text does not
          cover, it said so {percent(elsewhere.declined)} of the time. With a question written to
          look answerable, that fell to {percent(tricky.declined)}, so a small model&apos;s answer
          is worth checking against the passages.
        </>
      }
      note={
        <>
          {elsewhere.questions}, {tricky.questions} and {answerable.questions} questions from SQuAD
          2.0. Some of the ones that look answerable do have an answer elsewhere in the article,
          which counts against the model here. It is one small open model, shrunk to 4 bits and
          asked once, so the hosted models in the lab may do better.
        </>
      }
    >
      <ShareList
        name="Said the passages have no answer"
        shares={[
          ["Not covered", elsewhere.declined],
          ["Looks covered", tricky.declined],
          ["Is covered", answerable.declined],
        ]}
      />
      <ShareList
        name="Gave the answer people gave, when it is covered"
        shares={[["Right", answerable.right]]}
      />
    </EvalDetail>
  );
}

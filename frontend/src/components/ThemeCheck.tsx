import results from "@/evals/themes.json";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const { batches, anySubjects, oneSubject, oneBank } = results;

/** Shows how well the themes match topics people gave, from the file the eval script writes. */
export function ThemeCheck() {
  const shares = (way: "chosenLine" | "oneLine"): [string, number][] => [
    ["Many subjects", anySubjects[way].togetherAndRight],
    ["One subject", oneSubject[way].togetherAndRight],
    ["One bank", oneBank[way].togetherAndRight],
  ];

  return (
    <EvalDetail
      title="Do the themes match the topics people see?"
      finding={
        <>
          Take two messages from one theme: in batches about many subjects, people had given both
          the same topic {percent(anySubjects.chosenLine.togetherAndRight)} of the time. When every
          message is about one subject the topics are harder to tell apart, and it is{" "}
          {percent(oneSubject.chosenLine.togetherAndRight)}, or{" "}
          {percent(oneBank.chosenLine.togetherAndRight)} for questions to one bank.
        </>
      }
      note={
        <>
          Checked on three sets of {batches} batches drawn from CLINC150 and Banking77, public
          questions that people sorted into topics. The other side of it is that two messages on one
          topic end up in the same theme {percent(anySubjects.chosenLine.found)},{" "}
          {percent(oneSubject.chosenLine.found)} and {percent(oneBank.chosenLine.found)} of the
          time.
        </>
      }
    >
      <ShareList name="Splits each batch as finely as it needs" shares={shares("chosenLine")} />
      <ShareList name="One line for every batch, as before" shares={shares("oneLine")} faded />
    </EvalDetail>
  );
}

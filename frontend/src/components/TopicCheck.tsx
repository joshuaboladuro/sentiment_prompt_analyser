import metrics from "../../public/models/labels/metrics.json";
import { EvalDetail } from "./EvalDetail";
import { percent, ShareList } from "./ShareList";

const topics = Object.entries(metrics.recall_by_topic).sort(([, a], [, b]) => b - a);

/** Shows how often the zero shot model picks the right topic, from the file its scoring script writes. */
export function TopicCheck() {
  return (
    <EvalDetail
      title="Does it pick the right topic?"
      finding={
        <>
          It picked the right one of {metrics.labels.length} topics for {percent(metrics.accuracy)}{" "}
          of {metrics.examples.toLocaleString("en-GB")} customer support requests. It was never
          trained on these topics, so one picked at random would be right{" "}
          {percent(1 / metrics.labels.length)} of the time.
        </>
      }
      note="Checked on public requests from the Bitext support dataset. They only cover three of the seven topics. The other four, and intent and tone, have not been measured."
    >
      <ShareList name="Right, by topic" shares={topics} />
    </EvalDetail>
  );
}

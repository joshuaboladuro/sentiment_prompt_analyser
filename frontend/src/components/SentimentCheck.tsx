import { LABELS, type Label } from "@/analysis/types";
import metrics from "../../public/models/sentiment/metrics.json";
import { EvalDetail } from "./EvalDetail";
import { LABEL_STYLE, withAlpha } from "./labelStyle";
import { percent } from "./ShareList";

const TRAINING_URL =
  "https://github.com/joshuaboladuro/sentiment_prompt_analyser/tree/main/training";

const { confusion } = metrics;
const opposite = confusion.positive.negative + confusion.negative.positive;

/** Of the tweets people gave one label, the share the model gave another. */
function shareRead(given: Label, read: Label): number {
  const row = confusion[given];
  return row[read] / LABELS.reduce((sum, label) => sum + row[label], 0);
}

/** Sets the model's label against people's, from the file the scoring script writes beside the model. */
export function SentimentCheck() {
  return (
    <EvalDetail
      title="Does it read the right sentiment?"
      finding={
        <>
          It gave {percent(metrics.accuracy)} of {metrics.examples.toLocaleString("en-GB")} public
          tweets the same label as people did. Most of the rest were a neutral read as something
          else, or the other way round. It took positive for negative, or negative for positive, in
          only {percent(opposite / metrics.examples)}.
        </>
      }
      note={
        <>
          Checked on the TweetEval test tweets, which it never trained on, with the same{" "}
          {metrics.size_mb} MB file your browser loads. Averaged over the three labels it is{" "}
          {percent(metrics.macro_recall)}, the official measure for this test.{" "}
          <a
            href={TRAINING_URL}
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-ink"
          >
            See how it was trained and scored
          </a>
          . It learned from English tweets, so the page says so when a message looks like another
          language.
        </>
      }
    >
      <table className="w-full table-fixed border-separate border-spacing-1 text-sm tabular-nums">
        <caption className="mb-2 text-left text-xs font-medium text-ink">
          What the model said, for each label people gave
        </caption>
        <thead>
          <tr className="text-xs text-muted">
            <th scope="col" className="text-left font-normal">
              People said
            </th>
            {LABELS.map((label) => (
              <th key={label} scope="col" className="font-normal">
                {LABEL_STYLE[label].name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {LABELS.map((given) => (
            <tr key={given}>
              <th scope="row" className="text-left text-xs font-normal text-muted">
                {LABEL_STYLE[given].name}
              </th>
              {LABELS.map((read) => (
                <td
                  key={read}
                  className="rounded-md py-3 text-center font-medium text-ink"
                  style={{
                    background: withAlpha(LABEL_STYLE[read].color, shareRead(given, read) * 0.6),
                  }}
                >
                  {percent(shareRead(given, read))}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </EvalDetail>
  );
}

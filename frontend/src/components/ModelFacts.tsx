import { BackedCheck } from "./BackedCheck";
import { ConfidenceCheck } from "./ConfidenceCheck";
import { EmotionCheck } from "./EmotionCheck";
import { RetrievalCheck } from "./RetrievalCheck";
import metrics from "../../public/models/sentiment/metrics.json";

const TRAINING_URL =
  "https://github.com/joshuaboladuro/sentiment_prompt_analyser/tree/main/training";

function percent(fraction: number): string {
  return `${(fraction * 100).toFixed(1)}%`;
}

/** Figures come from metrics.json, which the scoring script writes beside the model it measured. */
export function ModelFacts() {
  return (
    <div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        <Fact name="Model" value="MiniLM-L6" detail="fine tuned, 8 bit" />
        <Fact
          name="Download"
          value={`${metrics.size_mb} MB`}
          detail="cached after the first visit"
        />
        <Fact name="Accuracy" value={percent(metrics.accuracy)} detail="TweetEval test set" />
        <Fact
          name="Macro recall"
          value={percent(metrics.macro_recall)}
          detail={`${metrics.examples.toLocaleString("en-GB")} test tweets`}
        />
      </dl>
      <p className="mt-4 text-xs text-muted">
        Measured on the public TweetEval sentiment test split with the same file your browser loads.{" "}
        <a
          href={TRAINING_URL}
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-ink"
        >
          See how it was trained and scored
        </a>
        . It was trained on English tweets, so scores for other languages are not reliable.
      </p>
      <ConfidenceCheck />
      <EmotionCheck />
      <RetrievalCheck />
      <BackedCheck />
    </div>
  );
}

function Fact({ name, value, detail }: { name: string; value: string; detail: string }) {
  return (
    <div>
      <dt className="text-sm font-medium text-ink">{name}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums text-ink">{value}</dd>
      <dd className="text-xs text-muted">{detail}</dd>
    </div>
  );
}

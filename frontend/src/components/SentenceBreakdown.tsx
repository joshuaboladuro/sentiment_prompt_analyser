import { formatTenths, toTenths } from "@/analysis/percent";
import { topLabel, type SentimentResult } from "@/analysis/types";
import { DistributionBar } from "./DistributionBar";
import { LABEL_STYLE } from "./labelStyle";

export function SentenceBreakdown({ sentences }: { sentences: SentimentResult[] }) {
  return (
    <div>
      <h2 className="mb-3 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        Sentence by sentence
      </h2>
      <ol className="space-y-3">
        {sentences.map((sentence, index) => (
          <SentenceRow key={index} sentence={sentence} />
        ))}
      </ol>
    </div>
  );
}

function SentenceRow({ sentence }: { sentence: SentimentResult }) {
  const label = topLabel(sentence.scores);
  const { name, color, text } = LABEL_STYLE[label];
  const tenths = toTenths(sentence.scores);

  return (
    <li className="border-l-4 pl-3" style={{ borderColor: color }}>
      <p className="text-sm text-zinc-800 dark:text-zinc-200">{sentence.text}</p>
      <div className="mt-1.5 flex items-center gap-3">
        <span className={`w-28 shrink-0 text-xs font-semibold tabular-nums ${text}`}>
          {name} {formatTenths(tenths[label])}
        </span>
        <DistributionBar scores={sentence.scores} thin />
      </div>
    </li>
  );
}

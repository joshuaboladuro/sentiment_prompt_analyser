import { countEmotions, summarise, type BatchResult } from "@/analysis/batch";
import { formatTenths, toTenths } from "@/analysis/percent";
import { LABELS } from "@/analysis/types";
import { BatchTable } from "./BatchTable";
import { Card } from "./Card";
import { DistributionBar } from "./DistributionBar";
import { LABEL_STYLE } from "./labelStyle";

const EMOTIONS_SHOWN = 5;

export function BatchResults({ results }: { results: BatchResult[] }) {
  const summary = summarise(results);
  const emotions = countEmotions(results).slice(0, EMOTIONS_SHOWN);
  const shares = toTenths(summary.shares);

  return (
    <Card aria-label="Batch results">
      <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {summary.total} {summary.total === 1 ? "message" : "messages"} by top label
      </h2>
      <dl className="mt-3 grid grid-cols-3 gap-4">
        {LABELS.map((label) => (
          <div key={label}>
            <dt className="text-sm text-zinc-600 dark:text-zinc-300">{LABEL_STYLE[label].name}</dt>
            <dd className={`text-2xl font-semibold tabular-nums ${LABEL_STYLE[label].text}`}>
              {formatTenths(shares[label])}
            </dd>
            <dd className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
              {summary.counts[label]} of {summary.total}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-4">
        <DistributionBar scores={summary.shares} />
      </div>

      {emotions.length > 0 && (
        <div className="mt-6">
          <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Most common emotions
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {emotions.map(([label, count]) => (
              <li
                key={label}
                className="rounded-full bg-indigo-50 px-3 py-1 text-sm text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200"
              >
                <span className="capitalize">{label}</span>{" "}
                <span className="tabular-nums opacity-70">{count}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <BatchTable results={results} counts={summary.counts} />
    </Card>
  );
}

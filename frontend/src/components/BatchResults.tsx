import { countEmotions, summarise, type BatchResult } from "@/analysis/batch";
import { formatTenths, toTenths } from "@/analysis/percent";
import { LABELS, topLabel } from "@/analysis/types";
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

      {/* Focusable so the table can be scrolled sideways from the keyboard on a narrow screen. */}
      <div
        role="region"
        aria-label="Scores for each message"
        tabIndex={0}
        className="mt-8 overflow-x-auto"
      >
        <table className="w-full min-w-[42rem] text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            <tr>
              <th className="pb-2 pr-4 font-medium">Message</th>
              <th className="pb-2 pr-4 font-medium">Label</th>
              <th className="pb-2 pr-4 font-medium">Emotion</th>
              {LABELS.map((label) => (
                <th key={label} className="pb-2 pl-4 text-right font-medium">
                  {LABEL_STYLE[label].name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {results.map((result, index) => (
              <ResultRow key={index} result={result} />
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function ResultRow({ result }: { result: BatchResult }) {
  const label = topLabel(result.scores);
  const tenths = toTenths(result.scores);

  return (
    <tr>
      <td className="py-2 pr-4 text-zinc-800 dark:text-zinc-200">{result.text}</td>
      <td className={`py-2 pr-4 font-medium ${LABEL_STYLE[label].text}`}>
        {LABEL_STYLE[label].name}
      </td>
      <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-300">
        {result.emotion ? (
          <span className="capitalize">{result.emotion.label}</span>
        ) : (
          <span className="text-zinc-500 dark:text-zinc-400">None clear</span>
        )}
      </td>
      {LABELS.map((score) => (
        <td
          key={score}
          className="py-2 pl-4 text-right tabular-nums text-zinc-600 dark:text-zinc-300"
        >
          {formatTenths(tenths[score])}
        </td>
      ))}
    </tr>
  );
}

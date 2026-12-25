import { formatTenths, toTenths } from "@/analysis/percent";
import { topLabel, type SentimentResult } from "@/analysis/types";
import { LABEL_STYLE } from "./labelStyle";

interface Props {
  history: SentimentResult[];
  onPick: (text: string) => void;
  onClear: () => void;
}

export function HistoryList({ history, onPick, onClear }: Props) {
  if (history.length === 0) return null;

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Recent
        </h2>
        <button
          type="button"
          onClick={onClear}
          className="text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          Clear history
        </button>
      </div>
      <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {history.map((entry) => {
          const label = topLabel(entry.scores);
          return (
            <li key={entry.text}>
              <button
                type="button"
                onClick={() => onPick(entry.text)}
                className="flex w-full items-center gap-3 py-2 text-left text-sm"
              >
                <span className="min-w-0 flex-1 truncate text-zinc-700 dark:text-zinc-200">
                  {entry.text}
                </span>
                <span
                  className={`shrink-0 text-xs font-semibold tabular-nums ${LABEL_STYLE[label].text}`}
                >
                  {LABEL_STYLE[label].name} {formatTenths(toTenths(entry.scores)[label])}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">Kept in this browser only.</p>
    </div>
  );
}

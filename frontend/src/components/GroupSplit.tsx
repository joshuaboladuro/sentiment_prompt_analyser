import { worstGroupLine, type Breakdown } from "@/analysis/breakdown";
import { Card } from "./Card";
import { LabelSplit } from "./LabelSplit";

interface Props {
  breakdown: Breakdown;
  /** Every column the messages can be split by. */
  columns: string[];
  onColumn: (column: string) => void;
}

/** The split of each group in a CSV column, so one product or region can be told from another. */
export function GroupSplit({ breakdown, columns, onColumn }: Props) {
  const { column, groups, blank } = breakdown;
  const worstLine = worstGroupLine(groups);

  return (
    <Card aria-label="Split by column">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          By {column}
        </h2>
        {columns.length > 1 && (
          <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300">
            Split by
            <select
              value={column}
              onChange={(event) => onColumn(event.target.value)}
              className="rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              {columns.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      <ul className="mt-4 grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
        {groups.map(({ name, summary }) => (
          <li key={name} className="min-w-0">
            <p className="mb-2 flex items-baseline justify-between gap-3 text-sm">
              <span className="font-semibold text-zinc-900 [overflow-wrap:anywhere] dark:text-zinc-100">
                {name}
              </span>
              <span className="shrink-0 tabular-nums text-zinc-500 dark:text-zinc-400">
                {summary.total} {summary.total === 1 ? "message" : "messages"}
              </span>
            </p>
            <LabelSplit shares={summary.shares} />
          </li>
        ))}
      </ul>
      {worstLine && <p className="mt-5 text-sm text-zinc-700 dark:text-zinc-300">{worstLine}</p>}
      <p className={`${worstLine ? "mt-2" : "mt-5"} text-xs text-zinc-500 dark:text-zinc-400`}>
        Largest negative share first. With only a few messages in a group, one more can move its
        share a lot.
        {blank > 0 &&
          ` ${blank} ${blank === 1 ? "message is" : "messages are"} left out because the ${column} was blank.`}
      </p>
    </Card>
  );
}

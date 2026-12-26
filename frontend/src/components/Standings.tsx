import type { Standing } from "@/library/store";
import { Card } from "./Card";
import { formatDollars, formatSeconds } from "./raceFormat";
import { modelName } from "./RaceView";

const CELL = "py-2 pr-3 text-right tabular-nums last:pr-0";

/** How each model has done on this visitor's own questions so far. */
export function Standings({ standings }: { standings: Standing[] }) {
  return (
    <Card aria-label="Your results so far">
      <h2 className="font-semibold text-zinc-900 dark:text-zinc-50">Your results so far</h2>
      <div tabIndex={0} role="group" aria-label="Table of results" className="mt-3 overflow-x-auto">
        <table className="w-full whitespace-nowrap text-sm text-zinc-800 dark:text-zinc-200">
          <thead className="text-xs text-zinc-500 dark:text-zinc-400">
            <tr>
              <th className="py-2 pr-3 text-left font-medium">Model</th>
              <th className={`${CELL} font-medium`}>Best</th>
              <th className={`${CELL} font-medium`}>Backed</th>
              <th className={`${CELL} font-medium`}>Time</th>
              <th className={`${CELL} font-medium`}>Cost of 1,000</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {standings.map(({ model, races, wins, milliseconds, dollars, backedShare }) => (
              <tr key={model}>
                <th className="py-2 pr-3 text-left font-medium">{modelName(model)}</th>
                <td className={CELL}>
                  {wins} of {races}
                </td>
                <td className={CELL}>
                  {backedShare === null ? "none" : `${Math.round(backedShare * 100)}%`}
                </td>
                <td className={CELL}>{formatSeconds(milliseconds)}</td>
                <td className={CELL}>{formatDollars(dollars)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

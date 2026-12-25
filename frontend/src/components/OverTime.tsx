import { formatTenths, shareTenths } from "@/analysis/percent";
import {
  mostNegative,
  periodName,
  type Bucket,
  type Period,
  type Timeline,
} from "@/analysis/timeline";
import { LABELS } from "@/analysis/types";
import { Card } from "./Card";
import { LabelKey } from "./LabelKey";
import { LABEL_STYLE } from "./labelStyle";

const PERIOD_WORDS: Record<Period, { each: string; named: (name: string) => string }> = {
  day: { each: "day by day", named: (name) => name },
  week: { each: "week by week", named: (name) => `the week of ${name}` },
  month: { each: "month by month", named: (name) => name },
};

function describe(bucket: Bucket, period: Period): string {
  const name = PERIOD_WORDS[period].named(periodName(bucket.start, period));
  const noun = bucket.total === 1 ? "message" : "messages";
  const split = LABELS.map((label) => `${bucket.counts[label]} ${label}`).join(", ");
  return bucket.total === 0 ? `${name}: no messages` : `${name}: ${bucket.total} ${noun}, ${split}`;
}

/** One sentence naming the period with the largest negative share, or null when nothing read negative. */
export function worstPeriodLine({ buckets, period }: Timeline): string | null {
  const worst = mostNegative(buckets);
  if (!worst) return null;
  const [share] = shareTenths([worst.counts.negative, worst.total - worst.counts.negative]);
  const name = PERIOD_WORDS[period].named(periodName(worst.start, period));
  return `The largest negative share was in ${name}: ${worst.counts.negative} of ${worst.total} (${formatTenths(share)}).`;
}

/** A bar per period: its height is how many messages arrived, its colours how they read. */
export function OverTime({ timeline }: { timeline: Timeline }) {
  const { buckets, period, undated } = timeline;
  const busiest = Math.max(...buckets.map((bucket) => bucket.total));
  const worstLine = worstPeriodLine(timeline);

  return (
    <Card aria-label="Over time">
      <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        Over time, {PERIOD_WORDS[period].each}
      </h2>
      <div className="mt-4 overflow-x-auto pb-1">
        <ol className="flex min-w-full items-end gap-1.5">
          {buckets.map((bucket) => (
            <li
              key={bucket.start}
              title={describe(bucket, period)}
              className="flex min-w-9 flex-1 flex-col items-center gap-1"
            >
              <span className="sr-only">{describe(bucket, period)}</span>
              <span aria-hidden className="text-xs tabular-nums text-zinc-600 dark:text-zinc-300">
                {bucket.total}
              </span>
              <div aria-hidden className="flex h-32 w-full max-w-12 flex-col justify-end">
                <div
                  className="flex w-full flex-col overflow-hidden rounded-t-md"
                  style={{ height: `${(bucket.total / busiest) * 100}%` }}
                >
                  {LABELS.map((label) => (
                    <div
                      key={label}
                      style={{
                        flexGrow: bucket.counts[label],
                        background: LABEL_STYLE[label].color,
                      }}
                    />
                  ))}
                </div>
              </div>
              <span
                aria-hidden
                className="whitespace-nowrap text-xs text-zinc-500 dark:text-zinc-400"
              >
                {periodName(bucket.start, period)}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <LabelKey className="mt-3" />
      <p className="mt-4 text-sm text-zinc-700 dark:text-zinc-300">
        {worstLine ?? "No message read negative in any period."}
      </p>
      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
        The height of a bar is how many messages fall in it and the colours show how many of them
        read positive, neutral and negative, in that order from the top.
        {period === "week" && " A week runs Monday to Sunday and is named by its Monday."}
        {undated > 0 &&
          ` ${undated} ${undated === 1 ? "message is" : "messages are"} left out because the date could not be read.`}
      </p>
    </Card>
  );
}

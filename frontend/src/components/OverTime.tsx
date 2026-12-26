import {
  namedPeriod,
  periodName,
  worstPeriodLine,
  type Bucket,
  type Period,
  type Timeline,
} from "@/analysis/timeline";
import { LABELS } from "@/analysis/types";
import { Card } from "./Card";
import { LabelKey } from "./LabelKey";
import { LABEL_STYLE } from "./labelStyle";
import { Section } from "./Section";

const EACH: Record<Period, string> = {
  day: "day by day",
  week: "week by week",
  month: "month by month",
  year: "year by year",
};

function describe(bucket: Bucket, period: Period): string {
  const name = namedPeriod(bucket.start, period);
  const noun = bucket.total === 1 ? "message" : "messages";
  const split = LABELS.map((label) => `${bucket.counts[label]} ${label}`).join(", ");
  return bucket.total === 0 ? `${name}: no messages` : `${name}: ${bucket.total} ${noun}, ${split}`;
}

/** A bar per period: its height is how many messages arrived, its colours how they read. */
export function OverTime({ timeline }: { timeline: Timeline }) {
  const { buckets, period, undated } = timeline;
  const busiest = Math.max(...buckets.map((bucket) => bucket.total));
  const worstLine = worstPeriodLine(timeline);

  const info = (
    <>
      The height of a bar is how many messages fall in it and the colours show how many of them read
      positive, neutral and negative, in that order from the top.
      {period === "week" && " A week runs Monday to Sunday and is named by its Monday."}
      {undated > 0 &&
        ` ${undated} ${undated === 1 ? "message is" : "messages are"} left out because the date could not be read.`}
    </>
  );

  return (
    <Card aria-label="Over time">
      <Section title={`Over time, ${EACH[period]}`} info={info}>
        {/* Relative, so the text for screen readers scrolls with the bars and cannot widen the page. */}
        <div
          tabIndex={0}
          role="group"
          aria-label="Chart over time"
          className="relative mt-4 overflow-x-auto pb-1"
        >
          <ol className="flex min-w-full items-end gap-1.5">
            {buckets.map((bucket) => (
              <li
                key={bucket.start}
                title={describe(bucket, period)}
                className="flex min-w-9 flex-1 flex-col items-center gap-1"
              >
                <span className="sr-only">{describe(bucket, period)}</span>
                <span aria-hidden className="text-xs tabular-nums text-soft">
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
                <span aria-hidden className="whitespace-nowrap text-xs text-muted">
                  {periodName(bucket.start, period)}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <LabelKey className="mt-3" />
        <p className="mt-4 text-sm text-soft">
          {worstLine ?? "No message read negative in any period."}
        </p>
      </Section>
    </Card>
  );
}

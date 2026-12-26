import { formatTenths, shareTenths } from "./percent";
import { topLabel, type Label, type SentimentResult } from "./types";

export type Period = "day" | "week" | "month" | "year";

export interface Bucket {
  /** The first day of the period, as YYYY-MM-DD. */
  start: string;
  total: number;
  /** How many messages in the period had each label as their top score. */
  counts: Record<Label, number>;
}

export interface Timeline {
  period: Period;
  /** Every period from the first dated message to the last, including the empty ones. */
  buckets: Bucket[];
  /** Messages left out because their date could not be read. */
  undated: number;
}

const MS_IN_DAY = 86_400_000;
const MOST_DAYS = 31;
const MOST_WEEKS = 26;
const MOST_DAYS_BY_MONTH = 3 * 366;

/** Databases fill in a missing date with one far off, such as 1900-01-01, 1970-01-01 or 9999-12-31. */
const FIRST_YEAR = 1971;
const LAST_YEAR = 2100;

/**
 * Reads the day from a date that puts the year first, such as 2026-10-05 or
 * 2026/10/05 14:30. Other orders are refused, because 04/05/2026 is a different
 * day depending on the country it was written in, and so are dates that only stand in
 * for a missing one.
 */
export function parseDay(cell: string): string | null {
  const match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?!\d)/.exec(cell.trim());
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  if (year < FIRST_YEAR || year > LAST_YEAR) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  const real = date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return real ? toDay(date) : null;
}

function toDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function periodStart(day: string, period: Period): string {
  const date = new Date(day);
  if (period === "week") {
    const daysSinceMonday = (date.getUTCDay() + 6) % 7;
    date.setUTCDate(date.getUTCDate() - daysSinceMonday);
  }
  if (period === "month") date.setUTCDate(1);
  if (period === "year") date.setUTCMonth(0, 1);
  return toDay(date);
}

function nextStart(start: string, period: Period): string {
  const date = new Date(start);
  if (period === "year") date.setUTCFullYear(date.getUTCFullYear() + 1);
  else if (period === "month") date.setUTCMonth(date.getUTCMonth() + 1);
  else date.setUTCDate(date.getUTCDate() + (period === "week" ? 7 : 1));
  return toDay(date);
}

/** The finest period that still keeps the chart to a readable number of bars. */
function periodFor(first: string, last: string): Period {
  const days = (Date.parse(last) - Date.parse(first)) / MS_IN_DAY + 1;
  if (days <= MOST_DAYS) return "day";
  if (days <= MOST_WEEKS * 7) return "week";
  return days <= MOST_DAYS_BY_MONTH ? "month" : "year";
}

/**
 * Counts the top labels period by period. Pass the day of each result in the same
 * order, null where it has none. Gives null when the dated messages all fall in one
 * period, because one bar is not a trend.
 */
export function buildTimeline(
  results: SentimentResult[],
  days: (string | null)[],
): Timeline | null {
  const dated = days.filter((day): day is string => day !== null).sort();
  if (dated.length === 0) return null;

  const period = periodFor(dated[0], dated[dated.length - 1]);
  const last = periodStart(dated[dated.length - 1], period);
  const buckets = new Map<string, Bucket>();
  for (let start = periodStart(dated[0], period); start <= last; start = nextStart(start, period)) {
    buckets.set(start, { start, total: 0, counts: { positive: 0, neutral: 0, negative: 0 } });
  }
  if (buckets.size < 2) return null;

  results.forEach((result, position) => {
    const day = days[position];
    if (day === null) return;
    const bucket = buckets.get(periodStart(day, period))!;
    bucket.total += 1;
    bucket.counts[topLabel(result.scores)] += 1;
  });
  return { period, buckets: [...buckets.values()], undated: results.length - dated.length };
}

/** The period where the largest share of messages read negative, the earlier one on a tie. */
export function mostNegative(buckets: Bucket[]): Bucket | null {
  let worst: Bucket | null = null;
  for (const bucket of buckets) {
    if (bucket.counts.negative === 0) continue;
    const share = bucket.counts.negative / bucket.total;
    if (!worst || share > worst.counts.negative / worst.total) worst = bucket;
  }
  return worst;
}

const DAY_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const MONTH_FORMAT = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "5 Oct" for a day or the first day of a week, "Oct 2026" for a month, "2026" for a year. */
export function periodName(start: string, period: Period): string {
  if (period === "year") return start.slice(0, 4);
  return (period === "month" ? MONTH_FORMAT : DAY_FORMAT).format(new Date(start));
}

/** The period as it reads inside a sentence: "the week of 5 Oct" for a week, its plain name otherwise. */
export function namedPeriod(start: string, period: Period): string {
  const name = periodName(start, period);
  return period === "week" ? `the week of ${name}` : name;
}

/** One sentence naming the period with the largest negative share, or null when nothing read negative. */
export function worstPeriodLine({ buckets, period }: Timeline): string | null {
  const worst = mostNegative(buckets);
  if (!worst) return null;
  const [share] = shareTenths([worst.counts.negative, worst.total - worst.counts.negative]);
  const name = namedPeriod(worst.start, period);
  return `The largest negative share was in ${name}: ${worst.counts.negative} of ${worst.total} (${formatTenths(share)}).`;
}

import { countEmotions, strongest, summarise, type BatchResult } from "@/analysis/batch";
import type { Beside } from "@/analysis/beside";
import { breakDown, type GroupColumn } from "@/analysis/breakdown";
import { formatTenths, toTenths } from "@/analysis/percent";
import { buildTimeline, worstPeriodLine } from "@/analysis/timeline";
import { LABELS, type Label } from "@/analysis/types";
import { describeScores, quote } from "./toolResults";

const EMOTIONS_LISTED = 5;
const MESSAGES_QUOTED = 2;
const COLUMNS_SPLIT = 2;
const GROUPS_LISTED = 6;

function emotionLine(results: BatchResult[]): string[] {
  const emotions = countEmotions(results);
  if (emotions.length === 0) return [];
  const [[commonest, count], ...others] = emotions.slice(0, EMOTIONS_LISTED);
  const rest = others.map(([label, fewer]) => `${label} in ${fewer}`).join(", ");
  return [`Most common emotion: ${commonest}, in ${count}.${rest && ` Then ${rest}.`}`];
}

function strongestLine(results: BatchResult[], label: Label): string[] {
  const quoted = strongest(results, label, MESSAGES_QUOTED).map(
    ({ text, scores }) => `${quote(text)} ${formatTenths(toTenths(scores)[label])}`,
  );
  return quoted.length > 0 ? [`Most ${label}: ${quoted.join(", ")}`] : [];
}

function groupLines(results: BatchResult[], column: GroupColumn): string[] {
  const { groups } = breakDown(results, column);
  const more = groups.length - GROUPS_LISTED;
  return [
    `By ${column.column}, with the number of messages in each, largest negative share first:`,
    ...groups
      .slice(0, GROUPS_LISTED)
      .map(({ name, summary }) => `${name} (${summary.total}): ${describeScores(summary.shares)}`),
    ...(more > 0 ? [`and ${more} more.`] : []),
  ];
}

function timeLine(results: BatchResult[], days: Beside["days"]): string[] {
  const timeline = days && buildTimeline(results, days);
  const worst = timeline && worstPeriodLine(timeline);
  return worst ? [`Over time: ${worst}`] : [];
}

/** How every loaded message reads, counted, and how the groups in an uploaded CSV compare. */
export function describeTotals(results: BatchResult[], { days, columns }: Beside): string {
  const { total, counts, shares } = summarise(results);
  return [
    `All ${total} loaded messages by top label: ${LABELS.map((label) => `${counts[label]} ${label}`).join(", ")}.`,
    // On a line of its own, so the step draws it as a bar.
    describeScores(shares),
    ...emotionLine(results),
    ...strongestLine(results, "negative"),
    ...strongestLine(results, "positive"),
    ...timeLine(results, days),
    ...columns.slice(0, COLUMNS_SPLIT).flatMap((column) => groupLines(results, column)),
  ].join("\n");
}

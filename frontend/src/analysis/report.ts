import { countEmotions, summarise, type BatchResult } from "./batch";
import { worstGroupLine, type Breakdown } from "./breakdown";
import { looksForeign } from "./language";
import { formatTenths, toTenths } from "./percent";
import { themeNames, type Theme } from "./themes";
import { periodName, worstPeriodLine, type Timeline } from "./timeline";
import { LABELS, topLabel, type Label, type Scores } from "./types";

const EMOTIONS_LISTED = 5;
const MESSAGES_QUOTED = 5;

export interface ReportParts {
  results: BatchResult[];
  /** Null until the batch has been grouped. */
  themes: Theme[] | null;
  /** Null when the batch came without dates. */
  timeline: Timeline | null;
  /** Left out when the batch came without a column to split it by. */
  breakdown?: Breakdown | null;
}

function capitalise(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function countOf(count: number): string {
  return `${count} ${count === 1 ? "message" : "messages"}`;
}

function splitOf(shares: Scores): string {
  const tenths = toTenths(shares);
  return LABELS.map((label) => `${label} ${formatTenths(tenths[label])}`).join(", ");
}

/** Line breaks and pipes would break a list item or a table cell. */
function onOneLine(text: string): string {
  return text.replace(/\s+/g, " ").replace(/\|/g, "\\|");
}

function quote(text: string): string {
  return `"${onOneLine(text)}"`;
}

function splitSection(results: BatchResult[]): string[] {
  const { total, counts, shares } = summarise(results);
  const tenths = toTenths(shares);
  return [
    "## Split by top label",
    "",
    ...LABELS.map(
      (label) =>
        `- ${capitalise(label)}: ${formatTenths(tenths[label])} (${counts[label]} of ${total})`,
    ),
  ];
}

function emotionSection(results: BatchResult[]): string[] {
  const emotions = countEmotions(results).slice(0, EMOTIONS_LISTED);
  if (emotions.length === 0) return [];
  return [
    "## Most common emotions",
    "",
    ...emotions.map(([label, count]) => `- ${capitalise(label)}: ${countOf(count)}`),
  ];
}

function languageNote(results: BatchResult[]): string[] {
  const foreign = results.filter(({ text }) => looksForeign(text)).length;
  if (foreign === 0) return [];
  return [
    "",
    `${foreign} of ${results.length} may not be in English, where the scores are close to a guess.`,
  ];
}

/** The messages that read most strongly as one label, strongest first. */
function strongestSection(results: BatchResult[], label: Label): string[] {
  const strongest = results
    .filter((result) => topLabel(result.scores) === label)
    .sort((a, b) => b.scores[label] - a.scores[label])
    .slice(0, MESSAGES_QUOTED);
  if (strongest.length === 0) return [];
  return [
    `## Most ${label} messages`,
    "",
    ...strongest.map(
      ({ text, scores }, position) =>
        `${position + 1}. ${quote(text)} (${label} ${formatTenths(toTenths(scores)[label])})`,
    ),
  ];
}

function themeSection(results: BatchResult[], themes: Theme[]): string[] {
  const names = themeNames(
    results.map((result) => result.text),
    themes,
  );
  const grouped = themes.reduce((sum, theme) => sum + theme.members.length, 0);
  return [
    "## Themes",
    "",
    ...themes.map((theme, position) => {
      const members = theme.members.map((member) => results[member]);
      const split = splitOf(summarise(members).shares);
      return `${position + 1}. **${capitalise(names[position])}**: ${countOf(members.length)}, ${split}. Typical: ${quote(members[0].text)}`;
    }),
    ...(themes.length > 0 ? [""] : []),
    `${grouped} of ${countOf(results.length)} fell into a theme.`,
  ];
}

function groupSection({ column, groups, blank }: Breakdown): string[] {
  const worstLine = worstGroupLine(groups);
  return [
    `## By ${onOneLine(column)}`,
    "",
    `| ${capitalise(onOneLine(column))} | Messages | ${LABELS.map(capitalise).join(" | ")} |`,
    "| --- | ---: | ---: | ---: | ---: |",
    ...groups.map(({ name, summary }) => {
      const tenths = toTenths(summary.shares);
      const shares = LABELS.map((label) => formatTenths(tenths[label])).join(" | ");
      return `| ${onOneLine(name)} | ${summary.total} | ${shares} |`;
    }),
    ...(worstLine || blank > 0 ? [""] : []),
    ...(worstLine ? [worstLine] : []),
    ...(blank > 0 ? [`${countOf(blank)} left out because the ${column} was blank.`] : []),
  ];
}

function timeSection(timeline: Timeline): string[] {
  const { buckets, period, undated } = timeline;
  return [
    "## Over time",
    "",
    `| ${capitalise(period)} | Messages | ${LABELS.map(capitalise).join(" | ")} |`,
    "| --- | ---: | ---: | ---: | ---: |",
    ...buckets.map(
      ({ start, total, counts }) =>
        `| ${periodName(start, period)} | ${total} | ${LABELS.map((label) => counts[label]).join(" | ")} |`,
    ),
    "",
    worstPeriodLine(timeline) ?? "No message read negative in any period.",
    ...(undated > 0
      ? [
          `${countOf(undated)} ${undated === 1 ? "is" : "are"} left out of the table because the date could not be read.`,
        ]
      : []),
  ];
}

/**
 * The batch written up as Markdown, to paste into a message or a document. It only repeats
 * figures the page already shows, and leaves out any section there is nothing to say in.
 */
export function batchReport({ results, themes, timeline, breakdown }: ReportParts): string {
  const sections = [
    [
      "# Sentiment report",
      "",
      `${countOf(results.length)} scored. Each one counts under its highest of positive, neutral and negative.`,
      ...languageNote(results),
    ],
    splitSection(results),
    emotionSection(results),
    strongestSection(results, "negative"),
    strongestSection(results, "positive"),
    breakdown ? groupSection(breakdown) : [],
    themes ? themeSection(results, themes) : [],
    timeline ? timeSection(timeline) : [],
  ];
  return `${sections
    .filter((section) => section.length > 0)
    .map((section) => section.join("\n"))
    .join("\n\n")}\n`;
}

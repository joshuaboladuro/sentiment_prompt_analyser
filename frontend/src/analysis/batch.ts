import type { GroupColumn } from "./breakdown";
import { toCsv } from "./csv";
import { clearestEmotion, type Emotion } from "./emotions";
import { toTenths } from "./percent";
import { LABELS, topLabel, type Label, type Scores, type SentimentResult } from "./types";

export const MAX_MESSAGES = 1000;
const CHUNK_SIZE = 25;

export interface BatchModels {
  classify: (texts: string[]) => Promise<Scores[]>;
  readEmotions: (texts: string[]) => Promise<Emotion[][]>;
}

export interface BatchResult extends SentimentResult {
  /** The clearest emotion in the message, or null when none was detected or could be read. */
  emotion: Emotion | null;
}

/**
 * Analyses messages a chunk at a time so progress can be shown and the worker stays responsive.
 * Once the signal is aborted no further chunk is started and what was scored so far is returned.
 */
export async function analyseInChunks(
  messages: string[],
  { classify, readEmotions }: BatchModels,
  onProgress: (done: number) => void,
  signal?: AbortSignal,
): Promise<BatchResult[]> {
  const results: BatchResult[] = [];
  for (let start = 0; start < messages.length && !signal?.aborted; start += CHUNK_SIZE) {
    const chunk = messages.slice(start, start + CHUNK_SIZE);
    const [scores, emotions] = await Promise.all([
      classify(chunk),
      // Sentiment is the point of a batch, so it still completes if the emotion model is unavailable.
      readEmotions(chunk).catch(() => null),
    ]);
    chunk.forEach((text, index) =>
      results.push({
        text,
        scores: scores[index],
        emotion: emotions ? clearestEmotion(emotions[index]) : null,
      }),
    );
    onProgress(results.length);
  }
  return results;
}

export interface BatchSummary {
  total: number;
  /** How many messages had each label as their top score. */
  counts: Record<Label, number>;
  /** The share of messages with each top label, adding up to 1. */
  shares: Scores;
}

export function summarise(results: SentimentResult[]): BatchSummary {
  const counts: Record<Label, number> = { positive: 0, neutral: 0, negative: 0 };
  for (const result of results) {
    counts[topLabel(result.scores)] += 1;
  }
  const shares = Object.fromEntries(
    LABELS.map((label) => [label, counts[label] / results.length]),
  ) as Scores;
  return { total: results.length, counts, shares };
}

/**
 * Spreadsheets run a cell that starts with one of these as a formula. A leading
 * apostrophe makes them show it as text, so a pasted review cannot run anything
 * when the export is opened.
 */
function neutraliseFormula(text: string): string {
  return /^[=+\-@]/.test(text) ? `'${text}` : text;
}

/** The messages that read most strongly as one label, strongest first. */
export function strongest(results: BatchResult[], label: Label, count: number): BatchResult[] {
  return results
    .filter(({ scores }) => topLabel(scores) === label)
    .sort((a, b) => b.scores[label] - a.scores[label])
    .slice(0, count);
}

/** Counts the clearest emotion of each message, most common first. */
export function countEmotions(results: BatchResult[]): [label: string, count: number][] {
  const counts = new Map<string, number>();
  for (const { emotion } of results) {
    if (emotion) counts.set(emotion.label, (counts.get(emotion.label) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}

const RESULT_COLUMNS = [
  "text",
  "label",
  ...LABELS.map((label) => `${label}_percent`),
  "emotion",
  "emotion_percent",
];

/** A column of the uploaded file can share a name with one written here, such as label. */
function keptColumnName(column: string): string {
  const taken = [...RESULT_COLUMNS, "date", "theme"].includes(column);
  return neutraliseFormula(taken ? `original_${column}` : column);
}

export interface ExtraColumns {
  /** The day of each message, in the same order as the results. */
  days?: (string | null)[] | null;
  /** The columns that sort the messages into groups, kept from the uploaded file. */
  columns?: GroupColumn[];
  /** The theme of each message, in the same order as the results. */
  themes?: (string | null)[] | null;
}

/**
 * Without extra columns the layout matches the file the command line tool writes.
 * A date column is only added when at least one day could be read.
 */
export function resultsToCsv(
  results: BatchResult[],
  { days, columns = [], themes }: ExtraColumns = {},
): string {
  const dated = days?.some((day) => day !== null) ? days : null;
  const header = [
    ...RESULT_COLUMNS,
    ...(dated ? ["date"] : []),
    ...columns.map(({ column }) => keptColumnName(column)),
    ...(themes ? ["theme"] : []),
  ];
  const rows = results.map(({ text, scores, emotion }, position) => {
    const tenths = toTenths(scores);
    return [
      neutraliseFormula(text),
      topLabel(scores),
      ...LABELS.map((label) => (tenths[label] / 10).toFixed(1)),
      emotion?.label ?? "",
      emotion ? (emotion.score * 100).toFixed(1) : "",
      ...(dated ? [dated[position] ?? ""] : []),
      ...columns.map(({ values }) => neutraliseFormula(values[position] ?? "")),
      ...(themes ? [themes[position] ?? ""] : []),
    ];
  });
  return toCsv([header, ...rows]);
}

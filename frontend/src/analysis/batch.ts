import { parseCsv, toCsv } from "./csv";
import { clearestEmotion, type Emotion } from "./emotions";
import { toTenths } from "./percent";
import { parseDay } from "./timeline";
import { LABELS, topLabel, type Label, type Scores, type SentimentResult } from "./types";

export const MAX_MESSAGES = 1000;
const CHUNK_SIZE = 25;
const HEADER_NAMES = new Set([
  "text",
  "message",
  "review",
  "comment",
  "feedback",
  "content",
  "body",
  "tweet",
]);
const DATE_HEADER_NAMES = new Set([
  "date",
  "day",
  "created",
  "created_at",
  "posted",
  "posted_at",
  "submitted",
  "submitted_at",
  "time",
  "timestamp",
  "datetime",
]);

export interface DateColumn {
  /** The header of the column the dates came from. */
  column: string;
  /** The day of each message as YYYY-MM-DD, in the same order, null where it could not be read. */
  days: (string | null)[];
}

export interface LoadedFile {
  messages: string[];
  /** The header of the CSV column that was read, or null when no header was recognised. */
  column: string | null;
  /** Present when the CSV also has a column of dates beside the messages. */
  dates: DateColumn | null;
}

/** Reads one message per line or per CSV row from a file the visitor picked. */
export async function messagesFromFile(file: File): Promise<LoadedFile> {
  const contents = await file.text();
  if (!file.name.toLowerCase().endsWith(".csv")) {
    return { messages: messagesFromLines(contents), column: null, dates: null };
  }
  const loaded = messagesFromCsv(contents);
  // Line breaks inside one CSV cell would otherwise split it into several messages.
  const messages = loaded.messages.map((message) => message.replace(/\s*\n\s*/g, " "));
  return { ...loaded, messages };
}

/** One line telling the visitor what was taken from their file. */
export function describeLoad(fileName: string, { messages, column, dates }: LoadedFile): string {
  const count = `${messages.length} ${messages.length === 1 ? "message" : "messages"}`;
  if (!fileName.toLowerCase().endsWith(".csv")) return `Read ${count} from ${fileName}.`;
  const read = `Read ${count} from the ${column ?? "first"} column of ${fileName}`;
  if (!dates) return `${read}.`;
  return dates.days.some((day) => day !== null)
    ? `${read}, with their dates from the ${dates.column} column.`
    : `${read}. The ${dates.column} column could not be read as dates, which need the year first, like 2026-10-05.`;
}

export interface BatchModels {
  classify: (texts: string[]) => Promise<Scores[]>;
  readEmotions: (texts: string[]) => Promise<Emotion[][]>;
}

export interface BatchResult extends SentimentResult {
  /** The clearest emotion in the message, or null when none was detected or could be read. */
  emotion: Emotion | null;
}

export function messagesFromLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * Reads the messages from a CSV. A real export rarely has them first, so the column whose
 * header has a recognisable name is used wherever it sits. With no such header the first
 * column is read and every row counts as a message. A column of dates is picked up the
 * same way, but only beside a named message column, since both rely on the header row.
 */
export function messagesFromCsv(text: string): LoadedFile {
  const rows = parseCsv(text);
  const header = (rows[0] ?? []).map((name) => name.trim());
  const named = header.findIndex((name) => HEADER_NAMES.has(name.toLowerCase()));
  const dated =
    named === -1
      ? -1
      : header.findIndex((name) => DATE_HEADER_NAMES.has(name.toLowerCase().replace(/[ -]/g, "_")));

  const kept = (named === -1 ? rows : rows.slice(1))
    .map((row) => ({ message: (row[Math.max(named, 0)] ?? "").trim(), date: row[dated] ?? "" }))
    .filter((row) => row.message);
  return {
    messages: kept.map((row) => row.message),
    column: named === -1 ? null : header[named],
    dates:
      dated === -1 ? null : { column: header[dated], days: kept.map((row) => parseDay(row.date)) },
  };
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

/** Counts the clearest emotion of each message, most common first. */
export function countEmotions(results: BatchResult[]): [label: string, count: number][] {
  const counts = new Map<string, number>();
  for (const { emotion } of results) {
    if (emotion) counts.set(emotion.label, (counts.get(emotion.label) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}

export interface ExtraColumns {
  /** The day of each message, in the same order as the results. */
  days?: (string | null)[] | null;
  /** The theme of each message, in the same order as the results. */
  themes?: (string | null)[] | null;
}

/**
 * Without extra columns the layout matches the file the command line tool writes.
 * A date column is only added when at least one day could be read.
 */
export function resultsToCsv(results: BatchResult[], { days, themes }: ExtraColumns = {}): string {
  const dated = days?.some((day) => day !== null) ? days : null;
  const header = [
    "text",
    "label",
    ...LABELS.map((label) => `${label}_percent`),
    "emotion",
    "emotion_percent",
    ...(dated ? ["date"] : []),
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
      ...(themes ? [themes[position] ?? ""] : []),
    ];
  });
  return toCsv([header, ...rows]);
}

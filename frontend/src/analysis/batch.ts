import { parseCsv, toCsv } from "./csv";
import { clearestEmotion, type Emotion } from "./emotions";
import { toTenths } from "./percent";
import { LABELS, topLabel, type Label, type Scores, type SentimentResult } from "./types";

export const MAX_MESSAGES = 1000;
const CHUNK_SIZE = 25;
const HEADER_NAMES = new Set(["text", "message", "review", "comment", "feedback"]);

/** Reads one message per line or per CSV row from a file the visitor picked. */
export async function messagesFromFile(file: File): Promise<string[]> {
  const contents = await file.text();
  const messages = file.name.toLowerCase().endsWith(".csv")
    ? messagesFromCsv(contents)
    : messagesFromLines(contents);
  // Line breaks inside one CSV cell would otherwise split it into several messages.
  return messages.map((message) => message.replace(/\s*\n\s*/g, " "));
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

/** Reads the first column of a CSV, skipping a header row when it has a recognisable name. */
export function messagesFromCsv(text: string): string[] {
  const messages = parseCsv(text)
    .map((row) => (row[0] ?? "").trim())
    .filter(Boolean);
  return HEADER_NAMES.has(messages[0]?.toLowerCase()) ? messages.slice(1) : messages;
}

/** Analyses messages a chunk at a time so progress can be shown and the worker stays responsive. */
export async function analyseInChunks(
  messages: string[],
  { classify, readEmotions }: BatchModels,
  onProgress: (done: number) => void,
): Promise<BatchResult[]> {
  const results: BatchResult[] = [];
  for (let start = 0; start < messages.length; start += CHUNK_SIZE) {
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

/**
 * Pass the theme of each message, in the same order as the results, to add a theme column.
 * Without it the layout matches the file the command line tool writes.
 */
export function resultsToCsv(results: BatchResult[], themes?: (string | null)[]): string {
  const header = [
    "text",
    "label",
    ...LABELS.map((label) => `${label}_percent`),
    "emotion",
    "emotion_percent",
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
      ...(themes ? [themes[position] ?? ""] : []),
    ];
  });
  return toCsv([header, ...rows]);
}

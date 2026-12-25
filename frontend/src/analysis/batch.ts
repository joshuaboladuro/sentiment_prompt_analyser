import { parseCsv, toCsv } from "./csv";
import { toTenths } from "./percent";
import { LABELS, topLabel, type Label, type Scores, type SentimentResult } from "./types";

export const MAX_MESSAGES = 1000;
const CHUNK_SIZE = 25;
const HEADER_NAMES = new Set(["text", "message", "review", "comment", "feedback"]);

type Classify = (texts: string[]) => Promise<Scores[]>;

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

/** Scores messages a chunk at a time so progress can be shown and the worker stays responsive. */
export async function classifyInChunks(
  messages: string[],
  classify: Classify,
  onProgress: (done: number) => void,
): Promise<SentimentResult[]> {
  const results: SentimentResult[] = [];
  for (let start = 0; start < messages.length; start += CHUNK_SIZE) {
    const chunk = messages.slice(start, start + CHUNK_SIZE);
    const scores = await classify(chunk);
    chunk.forEach((text, index) => results.push({ text, scores: scores[index] }));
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

export function resultsToCsv(results: SentimentResult[]): string {
  const header = ["text", "label", ...LABELS.map((label) => `${label}_percent`)];
  const rows = results.map(({ text, scores }) => {
    const tenths = toTenths(scores);
    return [
      neutraliseFormula(text),
      topLabel(scores),
      ...LABELS.map((label) => (tenths[label] / 10).toFixed(1)),
    ];
  });
  return toCsv([header, ...rows]);
}

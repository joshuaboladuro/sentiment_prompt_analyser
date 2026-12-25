import type { SentimentResult } from "./types";

export const HISTORY_LIMIT = 8;
const STORAGE_KEY = "history";

/** Puts the newest result first, drops an older copy of the same text and keeps the list short. */
export function addToHistory(
  history: SentimentResult[],
  result: SentimentResult,
): SentimentResult[] {
  const others = history.filter((entry) => entry.text !== result.text);
  return [result, ...others].slice(0, HISTORY_LIMIT);
}

export function loadHistory(storage: Pick<Storage, "getItem">): SentimentResult[] {
  try {
    const saved: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function saveHistory(storage: Pick<Storage, "setItem">, history: SentimentResult[]): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Storage can be full or blocked. History is a convenience, so the app carries on without it.
  }
}

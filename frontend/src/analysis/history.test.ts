import { expect, test } from "vitest";
import { HISTORY_LIMIT, addToHistory, loadHistory, saveHistory } from "./history";
import type { SentimentResult } from "./types";

const entry = (text: string): SentimentResult => ({
  text,
  scores: { positive: 0.5, neutral: 0.3, negative: 0.2 },
});

function fakeStorage(initial: string | null = null) {
  let value = initial;
  const storage = {
    getItem: () => value,
    setItem: (_key: string, next: string) => {
      value = next;
    },
  };
  return () => storage;
}

test("puts the newest result first", () => {
  const history = addToHistory([entry("old")], entry("new"));

  expect(history.map((item) => item.text)).toEqual(["new", "old"]);
});

test("moves a repeated text to the front instead of listing it twice", () => {
  const history = addToHistory([entry("b"), entry("a")], entry("a"));

  expect(history.map((item) => item.text)).toEqual(["a", "b"]);
});

test("forgets the oldest results beyond the limit", () => {
  let history: SentimentResult[] = [];
  for (let index = 0; index <= HISTORY_LIMIT; index++) {
    history = addToHistory(history, entry(`message ${index}`));
  }

  expect(history).toHaveLength(HISTORY_LIMIT);
  expect(history.at(-1)?.text).toBe("message 1");
});

test("what is saved can be loaded again", () => {
  const storage = fakeStorage();

  saveHistory(storage, [entry("kept")]);

  expect(loadHistory(storage)).toEqual([entry("kept")]);
});

test("starts empty when nothing usable is stored", () => {
  expect(loadHistory(fakeStorage())).toEqual([]);
  expect(loadHistory(fakeStorage("not json"))).toEqual([]);
  expect(loadHistory(fakeStorage('{"a":1}'))).toEqual([]);
});

test("carries on without a history when the browser blocks storage", () => {
  const blocked = () => {
    throw new DOMException("Access is denied", "SecurityError");
  };

  expect(loadHistory(blocked)).toEqual([]);
  expect(() => saveHistory(blocked, [entry("lost")])).not.toThrow();
});

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { SentimentResult } from "./types";
import { SETTLE_MS, useHistory } from "./useHistory";

const entry = (text: string): SentimentResult => ({
  text,
  scores: { positive: 0.5, neutral: 0.3, negative: 0.2 },
});

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test("saves a result once it has settled, not while it is still changing", () => {
  const { result, rerender } = renderHook(({ current }) => useHistory(current), {
    initialProps: { current: entry("Lov") },
  });

  rerender({ current: entry("Loved it") });
  act(() => vi.advanceTimersByTime(SETTLE_MS));

  expect(result.current.history.map((item) => item.text)).toEqual(["Loved it"]);
});

test("brings back saved results on the next visit", () => {
  const first = renderHook(() => useHistory(entry("Loved it")));
  act(() => vi.advanceTimersByTime(SETTLE_MS));
  first.unmount();

  const { result } = renderHook(() => useHistory(null));

  expect(result.current.history.map((item) => item.text)).toEqual(["Loved it"]);
});

test("clearing forgets everything, including what was stored", () => {
  const { result } = renderHook(() => useHistory(entry("Loved it")));
  act(() => vi.advanceTimersByTime(SETTLE_MS));

  act(() => result.current.clear());

  expect(result.current.history).toEqual([]);
  expect(renderHook(() => useHistory(null)).result.current.history).toEqual([]);
});

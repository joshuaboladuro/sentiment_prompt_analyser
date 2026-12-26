import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Scores } from "./types";
import { DEBOUNCE_MS, useLiveSentiment } from "./useLiveSentiment";

const POSITIVE: Scores = { positive: 0.9, neutral: 0.07, negative: 0.03 };
const NEGATIVE: Scores = { positive: 0.05, neutral: 0.15, negative: 0.8 };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

async function finishTyping() {
  await act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS));
}

test("scores the trimmed text once typing pauses", async () => {
  const classify = vi.fn().mockResolvedValue([POSITIVE]);
  const { result } = renderHook(() => useLiveSentiment("  lovely  ", classify));

  expect(classify).not.toHaveBeenCalled();
  await finishTyping();

  expect(classify).toHaveBeenCalledWith(["lovely"], expect.any(AbortSignal));
  expect(result.current.result).toEqual({
    overall: { text: "lovely", scores: POSITIVE },
    sentences: [],
  });
});

test("scores each sentence alongside the whole text", async () => {
  const classify = vi.fn().mockResolvedValue([POSITIVE, POSITIVE, NEGATIVE]);
  const { result } = renderHook(() => useLiveSentiment("Loved it. Hated the queue.", classify));

  await finishTyping();

  expect(classify).toHaveBeenCalledWith(
    ["Loved it. Hated the queue.", "Loved it.", "Hated the queue."],
    expect.any(AbortSignal),
  );
  expect(result.current.result?.sentences).toEqual([
    { text: "Loved it.", scores: POSITIVE },
    { text: "Hated the queue.", scores: NEGATIVE },
  ]);
});

test("only scores the latest text while the visitor is still typing", async () => {
  const classify = vi.fn().mockResolvedValue([POSITIVE]);
  const { rerender } = renderHook(({ text }) => useLiveSentiment(text, classify), {
    initialProps: { text: "lov" },
  });

  rerender({ text: "lovely" });
  await finishTyping();

  expect(classify).toHaveBeenCalledTimes(1);
  expect(classify).toHaveBeenCalledWith(["lovely"], expect.any(AbortSignal));
});

test("ignores an answer that arrives after the text has changed", async () => {
  let answerFirst: (scores: Scores[]) => void = () => {};
  const classify = vi
    .fn()
    .mockReturnValueOnce(new Promise<Scores[]>((resolve) => (answerFirst = resolve)))
    .mockResolvedValueOnce([NEGATIVE]);
  const { result, rerender } = renderHook(({ text }) => useLiveSentiment(text, classify), {
    initialProps: { text: "lovely" },
  });
  await finishTyping();

  rerender({ text: "awful" });
  await finishTyping();
  await act(async () => answerFirst([POSITIVE]));

  expect(result.current.result?.overall).toEqual({ text: "awful", scores: NEGATIVE });
});

test("cancels the scoring of a text once the text changes", async () => {
  const classify = vi.fn().mockReturnValue(new Promise<Scores[]>(() => {}));
  const { rerender } = renderHook(({ text }) => useLiveSentiment(text, classify), {
    initialProps: { text: "lovely" },
  });
  await finishTyping();
  const signal: AbortSignal = classify.mock.calls[0][1];
  expect(signal.aborted).toBe(false);

  rerender({ text: "awful" });

  expect(signal.aborted).toBe(true);
});

test("clears the result when the text is emptied", async () => {
  const classify = vi.fn().mockResolvedValue([POSITIVE]);
  const { result, rerender } = renderHook(({ text }) => useLiveSentiment(text, classify), {
    initialProps: { text: "lovely" },
  });
  await finishTyping();

  rerender({ text: "   " });

  expect(result.current.result).toBeNull();
});

test("reports a failed analysis", async () => {
  const classify = vi.fn().mockRejectedValue(new Error("model missing"));
  const { result } = renderHook(() => useLiveSentiment("lovely", classify));

  await finishTyping();

  expect(result.current.error).toBe("model missing");
});

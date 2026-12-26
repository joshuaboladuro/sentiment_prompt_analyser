import { renderHook, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import type { Scores, SentimentResult } from "./types";
import { useWordImpact } from "./useWordImpact";

const POSITIVE: Scores = { positive: 0.8, neutral: 0.1, negative: 0.1 };
const FLAT: Scores = { positive: 0.2, neutral: 0.5, negative: 0.3 };

const GREAT_FOOD: SentimentResult = { text: "great food", scores: POSITIVE };
const SLOW_SERVICE: SentimentResult = { text: "slow service", scores: FLAT };

test("measures the words of the result it is given", async () => {
  const classify = vi.fn().mockResolvedValue([FLAT, POSITIVE]);
  const { result } = renderHook(() => useWordImpact(GREAT_FOOD, classify));

  expect(result.current).toBeNull();
  await waitFor(() => expect(result.current).not.toBeNull());

  expect(result.current?.map((word) => word.text)).toEqual(["great", " ", "food"]);
  expect(result.current?.[0].without).toEqual(FLAT);
});

test("cancels the measuring once the result is replaced", () => {
  const classify = vi.fn().mockReturnValue(new Promise<Scores[]>(() => {}));
  const { rerender } = renderHook(({ result }) => useWordImpact(result, classify), {
    initialProps: { result: GREAT_FOOD },
  });
  const signal: AbortSignal = classify.mock.calls[0][1];
  expect(signal.aborted).toBe(false);

  rerender({ result: SLOW_SERVICE });

  expect(signal.aborted).toBe(true);
});

import { renderHook, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import type { Scores } from "./types";
import { useScoresFor } from "./useScoresFor";

const GOOD: Scores = { positive: 0.9, neutral: 0.05, negative: 0.05 };
const BAD: Scores = { positive: 0.1, neutral: 0.1, negative: 0.8 };
const TEXTS = ["love it", "it broke"];

function classifyByWord(texts: string[]) {
  return Promise.resolve(texts.map((text) => (text.includes("love") ? GOOD : BAD)));
}

test("scores the texts it is given", async () => {
  const { result } = renderHook(() => useScoresFor(TEXTS, classifyByWord));

  await waitFor(() => expect(result.current.size).toBe(2));
  expect(result.current.get("love it")).toEqual(GOOD);
  expect(result.current.get("it broke")).toEqual(BAD);
});

test("only asks about the new texts when the list grows", async () => {
  const classify = vi.fn(classifyByWord);
  const { result, rerender } = renderHook(({ texts }) => useScoresFor(texts, classify), {
    initialProps: { texts: TEXTS },
  });
  await waitFor(() => expect(result.current.size).toBe(2));

  rerender({ texts: [...TEXTS, "love the app"] });
  await waitFor(() => expect(result.current.size).toBe(3));

  expect(classify.mock.calls).toEqual([[TEXTS], [["love the app"]]]);
});

test("asks again later for texts whose scoring failed", async () => {
  const classify = vi.fn(classifyByWord).mockRejectedValueOnce(new Error("model missing"));
  const { result, rerender } = renderHook(({ texts }) => useScoresFor(texts, classify), {
    initialProps: { texts: TEXTS },
  });
  await waitFor(() => expect(classify).toHaveBeenCalledTimes(1));
  expect(result.current.size).toBe(0);

  rerender({ texts: [...TEXTS] });

  await waitFor(() => expect(result.current.size).toBe(2));
});

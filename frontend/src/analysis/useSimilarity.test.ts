import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DEBOUNCE_MS, useSimilarity } from "./useSimilarity";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

async function finishTyping() {
  await act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS));
}

test("gives the cosine similarity of the two texts once typing pauses", async () => {
  const embed = vi.fn().mockResolvedValue([
    [1, 0],
    [0.6, 0.8],
  ]);
  const { result } = renderHook(() => useSimilarity(" Fix this ", "Please fix this", embed));

  expect(result.current).toBeNull();
  await finishTyping();

  expect(embed).toHaveBeenCalledWith(["Fix this", "Please fix this"]);
  expect(result.current).toBeCloseTo(0.6);
});

test("waits until both texts have something in them", async () => {
  const embed = vi.fn();
  renderHook(() => useSimilarity("Fix this", "  ", embed));

  await finishTyping();

  expect(embed).not.toHaveBeenCalled();
});

test("goes back to nothing when the embedding model fails", async () => {
  const embed = vi.fn().mockRejectedValue(new Error("model missing"));
  const { result } = renderHook(() => useSimilarity("Fix this", "Please fix this", embed));

  await finishTyping();

  expect(result.current).toBeNull();
});

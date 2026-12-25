import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { SearchIndex } from "./search";
import { DEBOUNCE_MS, useSearch } from "./useSearch";

const INDEX: SearchIndex = {
  messages: ["late parcel", "great phone"],
  embeddings: [
    [1, 0],
    [0, 1],
  ],
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

async function finishTyping() {
  await act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS));
}

test("embeds the trimmed query once typing pauses and ranks the messages", async () => {
  const embed = vi.fn().mockResolvedValue([[0, 1]]);
  const { result } = renderHook(() => useSearch(" phones ", INDEX, embed));

  expect(embed).not.toHaveBeenCalled();
  await finishTyping();

  expect(embed).toHaveBeenCalledWith(["phones"]);
  expect(result.current).toEqual([
    { text: "great phone", similarity: 1 },
    { text: "late parcel", similarity: 0 },
  ]);
});

test("does nothing without an index or a query", async () => {
  const embed = vi.fn();
  renderHook(() => useSearch("phones", null, embed));
  renderHook(() => useSearch("  ", INDEX, embed));

  await finishTyping();

  expect(embed).not.toHaveBeenCalled();
});

test("clears the hits when the index is replaced with nothing", async () => {
  const embed = vi.fn().mockResolvedValue([[0, 1]]);
  const { result, rerender } = renderHook(
    ({ index }: { index: SearchIndex | null }) => useSearch("phones", index, embed),
    { initialProps: { index: INDEX as SearchIndex | null } },
  );
  await finishTyping();

  rerender({ index: null });

  expect(result.current).toBeNull();
});

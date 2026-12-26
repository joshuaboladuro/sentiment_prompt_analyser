import { renderHook, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import type { Emotion } from "./emotions";
import { useReading } from "./useReading";

const GRATEFUL: Emotion[] = [{ label: "gratitude", score: 0.87, detected: true }];
const ANGRY: Emotion[] = [{ label: "anger", score: 0.6, detected: true }];

test("asks about the text it is given", async () => {
  const readEmotions = vi.fn().mockResolvedValue([GRATEFUL]);

  const { result } = renderHook(() => useReading("thanks", readEmotions));

  await waitFor(() => expect(result.current).toEqual(GRATEFUL));
  expect(readEmotions).toHaveBeenCalledWith(["thanks"], expect.any(AbortSignal));
});

test("asks for nothing when there is no text", () => {
  const readEmotions = vi.fn();

  const { result } = renderHook(() => useReading(null, readEmotions));

  expect(result.current).toBeNull();
  expect(readEmotions).not.toHaveBeenCalled();
});

test("drops an answer that arrives after the text has changed", async () => {
  let answerFirst: (emotions: Emotion[][]) => void = () => {};
  const readEmotions = vi
    .fn()
    .mockReturnValueOnce(new Promise<Emotion[][]>((resolve) => (answerFirst = resolve)))
    .mockResolvedValueOnce([ANGRY]);

  const { result, rerender } = renderHook(({ text }) => useReading(text, readEmotions), {
    initialProps: { text: "thanks" },
  });
  rerender({ text: "this is awful" });
  await waitFor(() => expect(result.current).toEqual(ANGRY));
  answerFirst([GRATEFUL]);

  await waitFor(() => expect(result.current).toEqual(ANGRY));
});

test("cancels the question once the text changes", () => {
  const readEmotions = vi.fn().mockReturnValue(new Promise<Emotion[][]>(() => {}));
  const { rerender } = renderHook(({ text }) => useReading(text, readEmotions), {
    initialProps: { text: "thanks" },
  });
  const signal: AbortSignal = readEmotions.mock.calls[0][1];
  expect(signal.aborted).toBe(false);

  rerender({ text: "this is awful" });

  expect(signal.aborted).toBe(true);
});

test("stays empty when the model cannot answer", async () => {
  const readEmotions = vi.fn().mockRejectedValue(new Error("model missing"));

  const { result } = renderHook(() => useReading("thanks", readEmotions));

  await waitFor(() => expect(readEmotions).toHaveBeenCalled());
  expect(result.current).toBeNull();
});

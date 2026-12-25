import { renderHook, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import type { Emotion } from "./emotions";
import { useEmotions } from "./useEmotions";

const GRATEFUL: Emotion[] = [{ label: "gratitude", score: 0.87, detected: true }];
const ANGRY: Emotion[] = [{ label: "anger", score: 0.6, detected: true }];

test("reads the emotions of the text it is given", async () => {
  const readEmotions = vi.fn().mockResolvedValue([GRATEFUL]);

  const { result } = renderHook(() => useEmotions("thanks", readEmotions));

  await waitFor(() => expect(result.current).toEqual(GRATEFUL));
  expect(readEmotions).toHaveBeenCalledWith(["thanks"]);
});

test("asks for nothing when there is no text", () => {
  const readEmotions = vi.fn();

  const { result } = renderHook(() => useEmotions(null, readEmotions));

  expect(result.current).toBeNull();
  expect(readEmotions).not.toHaveBeenCalled();
});

test("drops an answer that arrives after the text has changed", async () => {
  let answerFirst: (emotions: Emotion[][]) => void = () => {};
  const readEmotions = vi
    .fn()
    .mockReturnValueOnce(new Promise<Emotion[][]>((resolve) => (answerFirst = resolve)))
    .mockResolvedValueOnce([ANGRY]);

  const { result, rerender } = renderHook(({ text }) => useEmotions(text, readEmotions), {
    initialProps: { text: "thanks" },
  });
  rerender({ text: "this is awful" });
  await waitFor(() => expect(result.current).toEqual(ANGRY));
  answerFirst([GRATEFUL]);

  await waitFor(() => expect(result.current).toEqual(ANGRY));
});

test("stays empty when the emotion model cannot answer", async () => {
  const readEmotions = vi.fn().mockRejectedValue(new Error("model missing"));

  const { result } = renderHook(() => useEmotions("thanks", readEmotions));

  await waitFor(() => expect(readEmotions).toHaveBeenCalled());
  expect(result.current).toBeNull();
});

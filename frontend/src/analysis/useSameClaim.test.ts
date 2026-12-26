import { act, renderHook, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { useSameClaim } from "./useSameClaim";

test("asks the model for nothing until the visitor does", async () => {
  const shareLabels = vi.fn(async () => [[[0.8]]]);
  const { result } = renderHook(() => useSameClaim("Pay now.", "Please pay.", shareLabels));
  expect(shareLabels).not.toHaveBeenCalled();

  act(() => result.current.request());

  await waitFor(() => expect(result.current.likelihood).toBe(0.8));
});

test("drops an answer about a version that has since changed", async () => {
  const answers: ((share: number) => void)[] = [];
  const shareLabels = vi.fn(
    () => new Promise<number[][][]>((resolve) => answers.push((share) => resolve([[[share]]]))),
  );
  const { result, rerender } = renderHook(
    ({ second }) => useSameClaim("Pay now.", second, shareLabels),
    { initialProps: { second: "Please pay." } },
  );
  act(() => result.current.request());

  rerender({ second: "Do not pay." });
  await act(async () => answers[0](0.9));
  await act(async () => answers[2](0.9));
  expect(result.current.likelihood).toBeNull();

  await act(async () => answers[1](0.1));
  await act(async () => answers[3](0.2));
  expect(result.current.likelihood).toBe(0.2);
});

test("waits for both versions", () => {
  const shareLabels = vi.fn();
  const { result } = renderHook(() => useSameClaim("Pay now.", undefined, shareLabels));

  act(() => result.current.request());

  expect(shareLabels).not.toHaveBeenCalled();
});

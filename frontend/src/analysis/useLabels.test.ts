import { act, renderHook, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { BUILT_IN_GROUPS, type LabelGroup } from "./labels";
import { useLabels } from "./useLabels";

/** Gives every group's first label the whole share. */
function firstLabelWins(_texts: string[], groups: LabelGroup[]): Promise<number[][][]> {
  return Promise.resolve([groups.map((group) => group.labels.map((_, index) => (index ? 0 : 1)))]);
}

test("asks the model for nothing until labels are requested", () => {
  const shareLabels = vi.fn(firstLabelWins);

  const { result } = renderHook(() => useLabels("where is my order?", shareLabels));

  expect(result.current.requested).toBe(false);
  expect(result.current.readings).toBeNull();
  expect(shareLabels).not.toHaveBeenCalled();
});

test("reads the built in groups once requested", async () => {
  const shareLabels = vi.fn(firstLabelWins);
  const { result } = renderHook(() => useLabels("where is my order?", shareLabels));

  act(() => result.current.request());

  await waitFor(() => expect(result.current.readings).not.toBeNull());
  expect(shareLabels).toHaveBeenCalledWith(["where is my order?"], BUILT_IN_GROUPS);
  expect(result.current.readings?.map((reading) => reading.name)).toEqual([
    "Intent",
    "Topic",
    "Tone",
  ]);
  expect(result.current.readings?.[0].ranked[0]).toEqual({
    label: BUILT_IN_GROUPS[0].labels[0],
    tenths: 1000,
  });
});

test("adds a group for the visitor's own labels", async () => {
  const shareLabels = vi.fn(firstLabelWins);
  const { result } = renderHook(() => useLabels("where is my order?", shareLabels));
  act(() => result.current.request());

  act(() => result.current.setOwnLabels(["refund", "tracking"]));

  await waitFor(() => expect(result.current.readings).toHaveLength(4));
  expect(result.current.readings?.[3]).toEqual({
    name: "Your labels",
    ranked: [
      { label: "refund", tenths: 1000 },
      { label: "tracking", tenths: 0 },
    ],
  });
});

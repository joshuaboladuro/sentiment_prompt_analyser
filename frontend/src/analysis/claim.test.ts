import { expect, test, vi } from "vitest";
import { sameClaim } from "./claim";
import type { LabelGroup } from "./labels";

test("asks whether each version follows from the other and keeps the likelier answer", async () => {
  const shareLabels = vi.fn(async ([text]: string[], _groups: LabelGroup[]) => [
    [[text === "Please pay by Friday." ? 0.9 : 0.2]],
  ]);

  expect(await sameClaim("Pay by Friday or else.", "Please pay by Friday.", shareLabels)).toBe(0.9);
  expect(shareLabels.mock.calls.map(([[text], [group]]) => [text, ...group.labels])).toEqual([
    ["Pay by Friday or else.", "Please pay by Friday."],
    ["Please pay by Friday.", "Pay by Friday or else."],
  ]);
});

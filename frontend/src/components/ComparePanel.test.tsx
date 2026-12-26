import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Scores } from "@/analysis/types";
import { DEBOUNCE_MS } from "@/analysis/useLiveSentiment";
import { ComparePanel } from "./ComparePanel";

const BLUNT: Scores = { positive: 0.05, neutral: 0.15, negative: 0.8 };
const POLITE: Scores = { positive: 0.6, neutral: 0.3, negative: 0.1 };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const NEVER = () => new Promise<number[][]>(() => {});

function renderPanel(props: Partial<ComponentProps<typeof ComparePanel>> = {}) {
  return render(
    <ComparePanel
      classify={vi.fn()}
      embed={NEVER}
      shareLabels={vi.fn()}
      labelStatus={{ phase: "ready" }}
      {...props}
    />,
  );
}

async function typeBothVersions() {
  fireEvent.change(screen.getByLabelText("First version"), { target: { value: "Fix this now" } });
  fireEvent.change(screen.getByLabelText("Second version"), {
    target: { value: "Could you fix this please" },
  });
  await act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS));
}

function classifyByPoliteness([text]: string[]) {
  return Promise.resolve([text.includes("please") ? POLITE : BLUNT]);
}

test("asks for two versions until both have a score", () => {
  renderPanel();

  expect(screen.getByText(/Write two versions/)).toBeTruthy();
});

test("shows the change in points between the two versions", async () => {
  renderPanel({ classify: classifyByPoliteness });

  await typeBothVersions();

  const rows = within(screen.getByRole("table")).getAllByRole("row");
  expect(rows.map((row) => row.textContent)).toEqual([
    "LabelFirstSecondChange",
    "Positive5.0%60.0%+55.0",
    "Neutral15.0%30.0%+15.0",
    "Negative80.0%10.0%\u221270.0",
  ]);
});

test("sums the change up in a sentence and says how close the two are in meaning", async () => {
  const embed = vi.fn().mockResolvedValue([
    [1, 0],
    [0.6, 0.8],
  ]);
  renderPanel({ classify: classifyByPoliteness, embed });

  await typeBothVersions();

  const difference = screen.getByRole("region", { name: "Difference" });
  expect(difference.textContent).toContain(
    "The second version reads 55.0 points more positive and 70.0 points less negative, which moves it from negative to positive.",
  );
  expect(difference.textContent).toContain("Close in meaning: 0.600");
});

test("warns that opposites can look close when only one version has a word like not", async () => {
  const embed = vi.fn().mockResolvedValue([[1], [0.9]]);
  renderPanel({ classify: classifyByPoliteness, embed });

  await typeBothVersions();
  expect(screen.queryByText(/a word like "not"/)).toBeNull();

  fireEvent.change(screen.getByLabelText("Second version"), {
    target: { value: "Do not fix this please" },
  });
  await act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS));
  expect(screen.getByText(/Only the second version has a word like "not"/)).toBeTruthy();
});

test("checks both versions make the same point, once asked", async () => {
  const shareLabels = vi.fn().mockResolvedValue([[[0.03]]]);
  renderPanel({ classify: classifyByPoliteness, shareLabels });
  await typeBothVersions();
  expect(shareLabels).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "Check they make the same point" }));
  await act(() => vi.advanceTimersByTimeAsync(0));

  expect(screen.getByRole("heading", { name: "Same point: 3.0%" })).toBeTruthy();
  expect(screen.getByText("Read both again.")).toBeTruthy();
});

test("swaps the two versions over", () => {
  renderPanel();
  const first = screen.getByLabelText("First version") as HTMLTextAreaElement;
  const second = screen.getByLabelText("Second version") as HTMLTextAreaElement;
  fireEvent.change(first, { target: { value: "Fix this now" } });

  fireEvent.click(screen.getByRole("button", { name: "Swap the two versions" }));

  expect(first.value).toBe("");
  expect(second.value).toBe("Fix this now");
});

test("fills in an example pair on request", () => {
  renderPanel();

  fireEvent.click(screen.getByRole("button", { name: "Use made up examples" }));

  expect((screen.getByLabelText("First version") as HTMLTextAreaElement).value).not.toBe("");
  expect((screen.getByLabelText("Second version") as HTMLTextAreaElement).value).not.toBe("");
});

test("warns under a version that is not in English", async () => {
  renderPanel({ classify: classifyByPoliteness });
  await typeBothVersions();
  expect(screen.queryByText("This may not be in English.")).toBeNull();

  fireEvent.change(screen.getByLabelText("Second version"), {
    target: { value: "¿Podrías arreglar esto, por favor?" },
  });
  await act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS));

  expect(screen.getAllByText("This may not be in English.")).toHaveLength(1);
});

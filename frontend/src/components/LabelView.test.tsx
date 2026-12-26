import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { expect, test, vi } from "vitest";
import type { GroupReading } from "@/analysis/labels";
import intent from "@/evals/intent.json";
import tone from "@/evals/tone.json";
import metrics from "../../public/models/labels/metrics.json";
import { LabelView } from "./LabelView";

const READINGS: GroupReading[] = [
  {
    name: "Intent",
    ranked: [
      { label: "question", tenths: 483 },
      { label: "suggestion", tenths: 238 },
      { label: "request", tenths: 204 },
      { label: "praise", tenths: 75 },
    ],
  },
  {
    name: "Tone",
    ranked: [
      { label: "factual", tenths: 612 },
      { label: "friendly", tenths: 388 },
    ],
  },
];

function renderView(props: Partial<ComponentProps<typeof LabelView>>) {
  return render(
    <LabelView
      requested
      onRequest={() => {}}
      readings={READINGS}
      status={{ phase: "ready" }}
      onOwnLabels={() => {}}
      {...props}
    />,
  );
}

test("offers the download and asks for nothing until the button is pressed", () => {
  const onRequest = vi.fn();
  renderView({ requested: false, readings: null, onRequest });

  expect(screen.getByText(/26 MB download/)).toBeTruthy();
  expect(onRequest).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Read intent, topic and tone" }));

  expect(onRequest).toHaveBeenCalledOnce();
});

test("shows each group's top label to one decimal place with two runners up", () => {
  renderView({});

  const rows = screen.getAllByRole("listitem").map((row) => row.textContent);
  expect(rows).toEqual([
    "Intent Question48.3%Suggestion 23.8% · Request 20.4%",
    "Tone Factual61.2%Friendly 38.8%",
  ]);
});

test("shows download progress in megabytes while the label model loads", () => {
  const status = { phase: "loading", loadedBytes: 12_800_000, totalBytes: 25_600_000 } as const;

  renderView({ readings: null, status });

  expect(screen.getByText("Downloading the label model, 12.8 of 25.6 MB")).toBeTruthy();
});

test("passes on the labels the visitor typed", () => {
  const onOwnLabels = vi.fn();
  renderView({ onOwnLabels });

  fireEvent.change(screen.getByLabelText(/Try your own labels/), {
    target: { value: "refund, late delivery" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Score" }));

  expect(onOwnLabels).toHaveBeenCalledWith(["refund", "late delivery"]);
});

test("states the measured accuracy and says what was not measured", () => {
  renderView({});

  const note = screen.getByText(/public customer support requests/).textContent;
  expect(note).toContain(`${(metrics.accuracy * 100).toFixed(1)}% of the time`);
  expect(note).toContain("12,952 public customer support requests");
  expect(note).toContain(`the right intent ${(intent.right * 100).toFixed(1)}% of the time`);
  expect(note).toContain(`the right tone ${(tone.right * 100).toFixed(1)}%`);
  expect(note).toContain("other topics and tones have not been measured");
});

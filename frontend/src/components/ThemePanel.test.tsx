import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import type { BatchResult } from "@/analysis/batch";
import type { Scores } from "@/analysis/types";
import { ThemePanel } from "./ThemePanel";

const POSITIVE: Scores = { positive: 0.9, neutral: 0.07, negative: 0.03 };
const NEGATIVE: Scores = { positive: 0.05, neutral: 0.15, negative: 0.8 };

function result(text: string, scores: Scores): BatchResult {
  return { text, scores, emotion: null };
}

const RESULTS = [
  result("The parcel arrived late", NEGATIVE),
  result("Lovely colour", POSITIVE),
  result("Late parcel again", NEGATIVE),
  result("My parcel came late but intact", POSITIVE),
];

/** Points the three parcel messages the same way and the other one elsewhere. */
const embed = async (texts: string[]) =>
  texts.map((text) => (text.toLowerCase().includes("parcel") ? [1, 0] : [0, 1]));

function group() {
  fireEvent.click(screen.getByRole("button", { name: "Group similar messages" }));
}

test("groups alike messages and shows the size, words and feeling of the theme", async () => {
  render(<ThemePanel results={RESULTS} embed={embed} />);

  group();

  const theme = (await screen.findAllByRole("listitem"))[0];
  expect(within(theme).getByText("late, parcel")).toBeTruthy();
  expect(within(theme).getByText("3 messages, 75.0%")).toBeTruthy();
  expect(within(theme).getByText("Negative 66.7%")).toBeTruthy();
  expect(within(theme).getByText("Positive 33.3%")).toBeTruthy();
  expect(within(theme).getByText("Neutral 0.0%")).toBeTruthy();
  expect(within(theme).getByText("All 3 messages")).toBeTruthy();
  expect(screen.getByText(/3 of 4 messages fell into a theme/)).toBeTruthy();
});

test("says so when no theme is found", async () => {
  const apart = async () => [
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  render(<ThemePanel results={RESULTS.slice(0, 3)} embed={apart} />);

  group();

  expect(await screen.findByText(/No theme found/)).toBeTruthy();
});

test("forgets its themes when a new batch arrives", async () => {
  const { rerender } = render(<ThemePanel results={RESULTS} embed={embed} />);
  group();
  await screen.findByText("late, parcel");

  rerender(<ThemePanel results={[...RESULTS]} embed={embed} />);

  expect(screen.queryByText("late, parcel")).toBeNull();
  expect(screen.getByRole("button", { name: "Group similar messages" })).toBeTruthy();
});

test("reports a failure to read the messages", async () => {
  render(
    <ThemePanel results={RESULTS} embed={() => Promise.reject(new Error("worker stopped"))} />,
  );

  group();

  expect((await screen.findByRole("alert")).textContent).toBe("worker stopped");
});

import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test } from "vitest";
import type { BatchResult } from "@/analysis/batch";
import { BatchTable } from "./BatchTable";

const RESULTS: BatchResult[] = [
  { text: "Fine", scores: { positive: 0.6, neutral: 0.3, negative: 0.1 }, emotion: null },
  { text: "Awful", scores: { positive: 0.05, neutral: 0.15, negative: 0.8 }, emotion: null },
  { text: "Loved it", scores: { positive: 0.9, neutral: 0.07, negative: 0.03 }, emotion: null },
];
const COUNTS = { positive: 2, neutral: 0, negative: 1 };

function messagesShown(): (string | null)[] {
  return screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0].textContent);
}

test("lists every message in the order given", () => {
  render(<BatchTable results={RESULTS} counts={COUNTS} />);

  expect(messagesShown()).toEqual(["Fine", "Awful", "Loved it"]);
  expect(screen.getByRole("button", { name: "All 3" }).getAttribute("aria-pressed")).toBe("true");
});

test("shows only the messages with the label that was picked", () => {
  render(<BatchTable results={RESULTS} counts={COUNTS} />);

  fireEvent.click(screen.getByRole("button", { name: "Positive 2" }));

  expect(messagesShown()).toEqual(["Fine", "Loved it"]);
});

test("sorts by a score when its heading is pressed and back again on a second press", () => {
  render(<BatchTable results={RESULTS} counts={COUNTS} />);
  const heading = screen.getByRole("columnheader", { name: /Positive/ });

  fireEvent.click(within(heading).getByRole("button"));
  expect(messagesShown()).toEqual(["Loved it", "Fine", "Awful"]);
  expect(heading.getAttribute("aria-sort")).toBe("descending");

  fireEvent.click(within(heading).getByRole("button"));
  expect(messagesShown()).toEqual(["Fine", "Awful", "Loved it"]);
  expect(heading.getAttribute("aria-sort")).toBe("none");
});

test("says so when no message has the label that was picked", () => {
  render(<BatchTable results={RESULTS} counts={COUNTS} />);

  fireEvent.click(screen.getByRole("button", { name: "Neutral 0" }));

  expect(screen.getByText("No message in this batch has that label.")).toBeTruthy();
});

function manyResults(count: number): BatchResult[] {
  return Array.from({ length: count }, (_, index) => ({
    text: `Message ${index + 1}`,
    scores:
      index % 2 === 0
        ? { positive: 0.9, neutral: 0.07, negative: 0.03 }
        : { positive: 0.05, neutral: 0.15, negative: 0.8 },
    emotion: null,
  }));
}

test("starts with ten messages of a long batch and shows more on request", () => {
  render(
    <BatchTable results={manyResults(120)} counts={{ positive: 60, neutral: 0, negative: 60 }} />,
  );

  expect(messagesShown()).toHaveLength(10);
  expect(screen.getByRole("status").textContent).toBe("Showing 10 of 120");

  fireEvent.click(screen.getByRole("button", { name: "Show 50 more" }));
  expect(messagesShown()).toHaveLength(60);

  fireEvent.click(screen.getByRole("button", { name: "Show 50 more" }));
  fireEvent.click(screen.getByRole("button", { name: "Show 10 more" }));
  expect(messagesShown()).toHaveLength(120);
  expect(screen.queryByRole("button", { name: /^Show/ })).toBeNull();
});

test("can list a long batch in full", () => {
  render(
    <BatchTable results={manyResults(120)} counts={{ positive: 60, neutral: 0, negative: 60 }} />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Show all 120" }));

  expect(messagesShown()).toHaveLength(120);
});

test("sorts the whole batch, not only the messages on show", () => {
  const results = manyResults(60);
  results[59] = {
    ...results[59],
    text: "Worst",
    scores: { positive: 0, neutral: 0.01, negative: 0.99 },
  };
  render(<BatchTable results={results} counts={{ positive: 30, neutral: 0, negative: 30 }} />);

  const heading = screen.getByRole("columnheader", { name: /Negative/ });
  fireEvent.click(within(heading).getByRole("button"));

  expect(messagesShown()[0]).toBe("Worst");
});

test("goes back to the first ten when another label is picked", () => {
  render(
    <BatchTable results={manyResults(120)} counts={{ positive: 60, neutral: 0, negative: 60 }} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Show all 120" }));

  fireEvent.click(screen.getByRole("button", { name: "Positive 60" }));

  expect(messagesShown()).toHaveLength(10);
  expect(screen.getByRole("status").textContent).toBe("Showing 10 of 60");
});

test("says nothing about how many are shown when the batch fits", () => {
  render(<BatchTable results={RESULTS} counts={COUNTS} />);

  expect(screen.queryByRole("status")).toBeNull();
});

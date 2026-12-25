import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import type { SearchIndex } from "@/analysis/search";
import { DEBOUNCE_MS } from "@/analysis/useSearch";
import { SearchPanel as ControlledSearchPanel } from "./SearchPanel";

type Embed = (texts: string[]) => Promise<number[][]>;

function SearchPanel({ embed }: { embed: Embed }) {
  const [index, setIndex] = useState<SearchIndex | null>(null);
  return <ControlledSearchPanel embed={embed} index={index} onIndex={setIndex} />;
}

const VECTORS: Record<string, number[]> = {
  "Parcel is late": [1, 0],
  "Love the phone": [0, 1],
  "slow delivery": [0.8, 0.6],
};

function embedByLookup(texts: string[]) {
  return Promise.resolve(texts.map((text) => VECTORS[text]));
}

function typeMessages(text: string) {
  fireEvent.change(screen.getByLabelText("Messages to search, one per line"), {
    target: { value: text },
  });
}

async function readMessages(count: number) {
  fireEvent.click(screen.getByRole("button", { name: `Read ${count} messages` }));
  await screen.findByRole("button", { name: `${count} messages ready to search` });
}

async function searchFor(query: string) {
  vi.useFakeTimers();
  fireEvent.change(screen.getByLabelText("Search by meaning"), { target: { value: query } });
  await act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS));
  vi.useRealTimers();
}

test("ranks the messages by how close they are to the query", async () => {
  render(<SearchPanel embed={vi.fn(embedByLookup)} />);

  typeMessages("Parcel is late\nLove the phone");
  await readMessages(2);
  await searchFor("slow delivery");

  const hits = within(screen.getByRole("region", { name: "Search" })).getAllByRole("listitem");
  expect(hits.map((hit) => hit.textContent)).toEqual([
    "Parcel is late0.800",
    "Love the phone0.600",
  ]);
});

test("keeps the search box closed until the messages have been read", () => {
  render(<SearchPanel embed={vi.fn()} />);

  typeMessages("Parcel is late");

  expect((screen.getByLabelText("Search by meaning") as HTMLInputElement).disabled).toBe(true);
});

test("asks for the messages to be read again after they are edited", async () => {
  render(<SearchPanel embed={vi.fn(embedByLookup)} />);
  typeMessages("Parcel is late\nLove the phone");
  await readMessages(2);

  typeMessages("Parcel is late");

  expect(screen.getByRole("button", { name: "Read 1 message" })).toBeTruthy();
});

test("fills in the made up examples on request", () => {
  render(<SearchPanel embed={vi.fn()} />);

  fireEvent.click(screen.getByRole("button", { name: "Use made up examples" }));

  expect(screen.getByRole("button", { name: "Read 12 messages" })).toBeTruthy();
});

test("reports a failure to read the messages", async () => {
  render(<SearchPanel embed={vi.fn().mockRejectedValue(new Error("model missing"))} />);

  typeMessages("Parcel is late");
  fireEvent.click(screen.getByRole("button", { name: "Read 1 message" }));

  expect((await screen.findByRole("alert")).textContent).toBe("model missing");
});

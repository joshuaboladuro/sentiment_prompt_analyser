import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import { NOTHING_BESIDE } from "@/analysis/beside";
import type { SearchIndex } from "@/analysis/search";
import type { Scores } from "@/analysis/types";
import { DEBOUNCE_MS } from "@/analysis/useSearch";
import { SearchPanel as ControlledSearchPanel } from "./SearchPanel";

type Embed = (texts: string[]) => Promise<number[][]>;

const NEGATIVE: Scores = { positive: 0.02, neutral: 0.08, negative: 0.9 };
const POSITIVE: Scores = { positive: 0.95, neutral: 0.04, negative: 0.01 };

function classifyByWord(texts: string[]) {
  return Promise.resolve(texts.map((text) => (text.includes("Love") ? POSITIVE : NEGATIVE)));
}

interface Props {
  embed: Embed;
  onIndex?: (index: SearchIndex | null) => void;
}

function SearchPanel({ embed, onIndex }: Props) {
  const [{ input, beside }, setTyped] = useState({ input: "", beside: NOTHING_BESIDE });
  const [index, setIndex] = useState<SearchIndex | null>(null);
  return (
    <ControlledSearchPanel
      embed={embed}
      classify={classifyByWord}
      input={input}
      beside={beside}
      onInput={(text, itsBeside) => setTyped({ input: text, beside: itsBeside })}
      index={index}
      onIndex={(built) => {
        setIndex(built);
        onIndex?.(built);
      }}
    />
  );
}

const VECTORS: Record<string, number[]> = {
  "Parcel is late": [1, 0],
  "Love the phone": [0, 1],
  "slow delivery": [0.8, 0.6],
  "where is my order": [0.98, 0.2],
};

function embedByLookup(texts: string[]) {
  return Promise.resolve(texts.map((text) => VECTORS[text]));
}

function hitTexts(): (string | null)[] {
  const [, results] = within(screen.getByRole("region", { name: "Search" })).getAllByRole("list");
  return within(results)
    .getAllByRole("listitem")
    .map((hit) => hit.textContent);
}

function typeMessages(text: string) {
  fireEvent.change(screen.getByLabelText("Messages to search, one per line"), {
    target: { value: text },
  });
}

async function readMessages(count: number) {
  fireEvent.click(screen.getByRole("button", { name: `Read ${count} messages` }));
  await screen.findByText(`${count} messages ready`);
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

  expect(hitTexts()).toEqual([
    "Parcel is late0.800Negative 90.0%",
    "Love the phone0.600Positive 95.0%",
  ]);
  expect(screen.getByText("Closest 2 of 2")).toBeTruthy();
});

test("counts the messages close to the query and moves with the line", async () => {
  render(<SearchPanel embed={vi.fn(embedByLookup)} />);
  typeMessages("Parcel is late\nLove the phone");
  await readMessages(2);
  await searchFor("where is my order");
  const matches = screen.getByRole("region", { name: "Matches" });
  await waitFor(() => expect(matches.textContent).toContain("Negative100.0%1 of 1"));
  expect(matches.textContent).toContain("1 of 2 messages at 0.30 or closer");

  fireEvent.change(screen.getByLabelText(/Count as a match from/), { target: { value: "0.2" } });

  await waitFor(() => expect(matches.textContent).toContain("2 of 2 messages at 0.20 or closer"));
  expect(matches.textContent).toContain("Negative50.0%1 of 2");
});

test("shows five hits at first and more on request", async () => {
  const messages = Array.from({ length: 7 }, (_, number) => `Message ${number}`);
  const embed = (texts: string[]) => Promise.resolve(texts.map(() => [1, 0]));
  render(<SearchPanel embed={embed} />);
  typeMessages(messages.join("\n"));
  await readMessages(7);
  await searchFor("anything");
  expect(hitTexts()).toHaveLength(5);

  fireEvent.click(screen.getByRole("button", { name: "Show 2 more" }));

  await waitFor(() => expect(hitTexts()).toHaveLength(7));
  expect(screen.queryByRole("button", { name: /Show \d+ more/ })).toBeNull();
});

test("offers example searches once the messages have been read", async () => {
  render(<SearchPanel embed={vi.fn(embedByLookup)} />);
  expect(screen.queryByRole("button", { name: "Late" })).toBeNull();
  typeMessages("Parcel is late\nLove the phone");
  await readMessages(2);

  fireEvent.click(screen.getByRole("button", { name: "Late" }));

  expect((screen.getByLabelText("Search by meaning") as HTMLInputElement).value).toBe(
    "late delivery",
  );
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

test("reads the made up examples and searches them in one press", async () => {
  const embed = (texts: string[]) => Promise.resolve(texts.map(() => [1, 0]));
  render(<SearchPanel embed={embed} />);

  fireEvent.click(screen.getByRole("button", { name: "Use made up examples" }));

  expect(await screen.findByText("12 messages ready")).toBeTruthy();
  expect(await screen.findByText("Closest 5 of 12")).toBeTruthy();
  expect((screen.getByLabelText("Search by meaning") as HTMLInputElement).value).toBe(
    "late delivery",
  );
});

test("reports a failure to read the messages", async () => {
  render(<SearchPanel embed={vi.fn().mockRejectedValue(new Error("model missing"))} />);

  typeMessages("Parcel is late");
  fireEvent.click(screen.getByRole("button", { name: "Read 1 message" }));

  expect((await screen.findByRole("alert")).textContent).toBe("model missing");
});

test("says which column an uploaded CSV was read from, without its dates", async () => {
  render(<SearchPanel embed={vi.fn()} />);
  const file = new File(["date,review\n2026-10-05,Loved it\n"], "dated.csv");

  fireEvent.change(screen.getByLabelText("Upload a .csv or .txt file"), {
    target: { files: [file] },
  });

  expect(
    await screen.findByText("Read 1 message from the review column of dated.csv."),
  ).toBeTruthy();
});

test("keeps the dates and groups of an uploaded CSV for the chat, until the box is edited", async () => {
  const onIndex = vi.fn();
  render(<SearchPanel embed={async (texts) => texts.map(() => [1, 0])} onIndex={onIndex} />);
  const rows = ["App,Slow", "Shop,Lovely", "App,Broken", "Shop,Fine"];
  const file = new File([["team,review", ...rows].join("\n")], "teams.csv");

  fireEvent.change(screen.getByLabelText("Upload a .csv or .txt file"), {
    target: { files: [file] },
  });
  await screen.findByText(/teams\.csv/);
  await readMessages(4);

  const columns = [{ column: "team", values: ["App", "Shop", "App", "Shop"] }];
  expect(onIndex.mock.lastCall?.[0].beside).toEqual({ days: null, columns });

  typeMessages("Slow\nLovely");
  await readMessages(2);
  expect(onIndex.mock.lastCall?.[0].beside).toEqual({ days: null, columns: [] });
});

test("holds the messages still while they are being read", async () => {
  let finish = () => {};
  const embed = (texts: string[]) =>
    new Promise<number[][]>((resolve) => {
      finish = () => resolve(texts.map((text) => VECTORS[text]));
    });
  render(<SearchPanel embed={embed} />);
  typeMessages("Parcel is late\nLove the phone");
  const box = screen.getByLabelText<HTMLTextAreaElement>("Messages to search, one per line");

  fireEvent.click(screen.getByRole("button", { name: "Read 2 messages" }));
  expect(box.readOnly).toBe(true);

  await act(async () => finish());
  expect(box.readOnly).toBe(false);
});

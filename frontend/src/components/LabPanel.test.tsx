import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { MODELS } from "@/agent/models";
import type { AnswerResponse } from "@/library/question";
import type { Memory, RaceEntry, Store } from "@/library/store";
import { LabPanel } from "./LabPanel";

const embed = async (texts: string[]) => texts.map(() => [1, 0]);

/** Keeps everything in arrays. The SQL itself is tested against a real database in store.test.ts. */
function fakeStore(): Store {
  const passages: { source: string; text: string }[] = [];
  const races: (RaceEntry & { won: boolean })[] = [];
  let memories: Memory[] = [];
  return {
    addPassages: async (source, texts) => {
      passages.push(...texts.map((text) => ({ source, text })));
    },
    sources: async () =>
      passages.length > 0 ? [{ name: passages[0].source, passages: passages.length }] : [],
    removeSource: async () => {
      passages.length = 0;
    },
    searchPassages: async (_question, limit) =>
      passages.slice(0, limit).map((hit) => ({ ...hit, embedding: [1, 0], similarity: 0.9 })),
    remember: async (question, answer) => {
      memories = [{ id: memories.length + 1, question, answer }, ...memories];
    },
    memories: async () => memories,
    recall: async () => memories.map((memory) => ({ ...memory, similarity: 0.8 })),
    forget: async (id) => {
      memories = memories.filter((memory) => memory.id !== id);
    },
    addRaceEntry: async (entry) => races.push({ ...entry, won: false }),
    markWinner: async (id) => {
      races[id - 1].won = true;
    },
    standings: async () =>
      races.map(({ model, milliseconds, dollars, won }) => ({
        model,
        races: 1,
        wins: won ? 1 : 0,
        milliseconds,
        dollars,
        backedShare: 1,
      })),
    clear: async () => {},
  };
}

const opened = vi.hoisted(() => ({ store: null as unknown }));
vi.mock("@/library/openStore", () => ({
  openStore: async () => ({ store: opened.store, saved: true }),
}));

/** Answers each question with the name of the model it was put to. */
function stubRoute() {
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    const { model } = JSON.parse(init.body as string);
    const reply: AnswerResponse = {
      status: "ok",
      answer: `${model} says late [1].`,
      milliseconds: 900,
      dollars: 0.00004,
      tokens: 250,
      visitorCallsLeft: 27,
    };
    return Response.json(reply);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

async function addText(text: string) {
  fireEvent.change(screen.getByLabelText("Text to add to your library"), {
    target: { value: text },
  });
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Add to library" }).hasAttribute("disabled")).toBe(
      false,
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "Add to library" }));
  await screen.findByRole("list", { name: "In your library" });
}

async function race(question: string) {
  fireEvent.change(screen.getByLabelText("Question for the models"), {
    target: { value: question },
  });
  fireEvent.click(screen.getByRole("button", { name: "Race them" }));
  await screen.findAllByRole("button", { name: "Best answer, keep it" });
}

beforeEach(() => {
  opened.store = fakeStore();
});
afterEach(() => vi.unstubAllGlobals());

test("cannot be asked anything while the library is empty", async () => {
  render(<LabPanel open embed={embed} />);
  await screen.findByText(/0 of 2000 passages/);

  fireEvent.change(screen.getByLabelText("Question for the models"), {
    target: { value: "What goes wrong?" },
  });

  expect(screen.getByRole("button", { name: "Race them" }).hasAttribute("disabled")).toBe(true);
});

test("puts one question and the same passages to every picked model", async () => {
  const fetchMock = stubRoute();
  render(<LabPanel open embed={embed} />);
  await addText("The parcel was late.");

  await race("What goes wrong?");

  const bodies = fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body as string));
  expect(new Set(bodies.map((body) => body.model)).size).toBe(3);
  for (const body of bodies) {
    expect(body).toMatchObject({
      question: "What goes wrong?",
      passages: ["The parcel was late."],
      memories: [],
    });
  }
  expect(await screen.findByText("27 of 30 AI calls left for you today")).toBeTruthy();
});

test("remembers the answer that was kept and passes it on next time", async () => {
  const fetchMock = stubRoute();
  render(<LabPanel open embed={embed} />);
  await addText("The parcel was late.");
  await race("What goes wrong?");

  fireEvent.click(screen.getAllByRole("button", { name: "Best answer, keep it" })[0]);
  const memory = await screen.findByRole("region", { name: "Memory" });
  expect(within(memory).getByText("What goes wrong?")).toBeTruthy();
  const results = screen.getByRole("region", { name: "Your results so far" });
  await waitFor(() => expect(results.textContent).toContain("1 of 1"));

  fetchMock.mockClear();
  await race("And with parcels?");
  const { memories } = JSON.parse(fetchMock.mock.calls[0][1].body as string);
  expect(memories).toHaveLength(1);
  expect(memories[0]).toContain("What goes wrong?");
});

test("leaves kept answers out when asked to", async () => {
  const fetchMock = stubRoute();
  render(<LabPanel open embed={embed} />);
  await addText("The parcel was late.");
  await race("What goes wrong?");
  fireEvent.click(screen.getAllByRole("button", { name: "Best answer, keep it" })[0]);
  await screen.findByRole("region", { name: "Memory" });

  fetchMock.mockClear();
  fireEvent.click(screen.getByLabelText("Use answers I kept before"));
  await race("And with parcels?");

  expect(JSON.parse(fetchMock.mock.calls[0][1].body as string).memories).toEqual([]);
});

test("takes no more than three models at once", async () => {
  render(<LabPanel open embed={embed} />);
  await screen.findByText(/0 of 2000 passages/);

  const boxes = MODELS.map(
    ({ name }) =>
      screen.getByRole("checkbox", { name: new RegExp(`^${name} `) }) as HTMLInputElement,
  );
  expect(boxes.filter((box) => box.checked)).toHaveLength(3);
  expect(boxes.filter((box) => box.disabled)).toHaveLength(MODELS.length - 3);

  fireEvent.click(boxes.find((box) => box.checked)!);
  expect(boxes.every((box) => !box.disabled)).toBe(true);
});

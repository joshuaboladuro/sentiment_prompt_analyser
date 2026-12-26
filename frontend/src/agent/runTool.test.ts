import { expect, test, vi } from "vitest";
import { groupByMeaning } from "@/analysis/grouping";
import type { LabelGroup } from "@/analysis/labels";
import { runTool, type Analysers } from "./runTool";
import { LOST_POINT } from "./toolResults";

const NEGATIVE = { positive: 0.1, neutral: 0.2, negative: 0.7 };
const POSITIVE = { positive: 0.8, neutral: 0.15, negative: 0.05 };

function analysers(overrides: Partial<Analysers> = {}): Analysers {
  return {
    classify: vi.fn(async (texts: string[]) => texts.map(() => NEGATIVE)),
    readEmotions: vi.fn(async () => [[{ label: "anger", score: 0.7, detected: true }]]),
    shareLabels: vi.fn(async (_texts: string[], groups: LabelGroup[]) => [
      groups.map(({ labels }) => labels.map((_, index) => (index === 0 ? 1 : 0))),
    ]),
    embed: vi.fn(async () => [[1, 0]]),
    groupByMeaning: vi.fn(async (embeddings: number[][]) => groupByMeaning(embeddings)),
    searchIndex: null,
    openLibrary: vi.fn(),
    ...overrides,
  };
}

test("classify answers with all three shares", async () => {
  expect(await runTool("classify", { text: "It broke." }, analysers())).toBe(
    "positive 10.0%, neutral 20.0%, negative 70.0%",
  );
});

test("classify warns when the text is in a language the model never learned", async () => {
  const text = "C'est vraiment nul, je ne reviendrai jamais.";

  expect((await runTool("classify", { text }, analysers())).split("\n")).toEqual([
    "positive 10.0%, neutral 20.0%, negative 70.0%",
    "This may not be in English, where these scores are close to a guess.",
  ]);
});

test("compare scores both versions and says whether they still say the same", async () => {
  const classify = vi.fn(async () => [NEGATIVE, POSITIVE]);
  const embed = vi.fn(async () => [
    [1, 0],
    [0.8, 0.6],
  ]);

  const result = await runTool(
    "compare",
    { before: "It is late.", after: "It is on its way." },
    analysers({ classify, embed }),
  );

  expect(classify).toHaveBeenCalledWith(["It is late.", "It is on its way."]);
  expect(result.split("\n")).toEqual([
    "Before: positive 10.0%, neutral 20.0%, negative 70.0%",
    "After: positive 80.0%, neutral 15.0%, negative 5.0%",
    "The second version reads 70.0 points more positive and 65.0 points less negative, which moves it from negative to positive.",
    "Close in meaning: 0.800, where 1.000 is as close as two texts get.",
    "Same point: 100.0%.",
  ]);
});

test("compare warns when neither version follows from the other", async () => {
  const result = await runTool(
    "compare",
    { before: "It is late.", after: "It is early." },
    analysers({
      classify: vi.fn(async () => [NEGATIVE, POSITIVE]),
      embed: vi.fn(async () => [[1], [0.9]]),
      shareLabels: vi.fn(async () => [[[0.04]]]),
    }),
  );

  expect(result).toContain(`Same point: 4.0%, so ${LOST_POINT}.`);
});

test("compare points out a word like not that only one version has", async () => {
  const classify = vi.fn(async () => [NEGATIVE, POSITIVE]);

  const result = await runTool(
    "compare",
    { before: "It did not work.", after: "It worked." },
    analysers({ classify, embed: vi.fn(async () => [[1], [0.9]]) }),
  );

  expect(result).toContain('Only the first version has a word like "not"');
});

test("emotions answers with the strongest emotions", async () => {
  expect(await runTool("emotions", { text: "It broke." }, analysers())).toMatch(
    /^anger 70\.0% \(clear\)/,
  );
});

test("labels reads intent, topic and tone", async () => {
  const result = await runTool("labels", { text: "Where is my parcel?" }, analysers());

  expect(result.split("\n").map((line) => line.split(":")[0])).toEqual(["Intent", "Topic", "Tone"]);
  expect(result).toContain("Intent: description of a problem 100.0%");
});

test("sentences scores each sentence on its own", async () => {
  const classify = vi.fn(async () => [POSITIVE, NEGATIVE]);

  const result = await runTool(
    "sentences",
    { text: "Lovely food. Slow service." },
    analysers({ classify }),
  );

  expect(classify).toHaveBeenCalledWith(["Lovely food.", "Slow service."]);
  expect(result.split("\n")).toHaveLength(2);
  expect(result).toContain('2. "Slow service." positive 10.0%, neutral 20.0%, negative 70.0%');
});

test("word_impact names the word that moved the score most", async () => {
  const classify = vi.fn(async (texts: string[]) =>
    texts.map((text) => (text.includes("broke") ? NEGATIVE : POSITIVE)),
  );

  const result = await runTool("word_impact", { text: "It broke again" }, analysers({ classify }));

  expect(result).toMatch(/largest first: "broke" \u2212135\.0/);
});

test("search ranks the loaded messages against the query", async () => {
  const searchIndex = {
    messages: ["Love the phone", "Parcel is late"],
    embeddings: [
      [0, 1],
      [1, 0],
    ],
  };

  const result = await runTool("search", { query: "slow delivery" }, analysers({ searchIndex }));

  expect(result.split("\n").slice(2)).toEqual(['1.000 "Parcel is late"', '0.000 "Love the phone"']);
});

test("search counts the close messages and says how they read", async () => {
  const searchIndex = {
    messages: ["Love the phone", "Parcel is late", "Late parcel again"],
    embeddings: [
      [0, 1],
      [1, 0],
      [0.8, 0.6],
    ],
  };
  const classify = vi.fn(async (texts: string[]) =>
    texts.map((text) => (text.includes("again") ? POSITIVE : NEGATIVE)),
  );

  const result = await runTool(
    "search",
    { query: "slow delivery" },
    analysers({ classify, searchIndex }),
  );

  expect(result.split("\n")[0]).toBe(
    "2 of the 3 loaded messages are at 0.30 similarity or closer. By top label those read positive 50.0%, neutral 0.0%, negative 50.0%.",
  );
  expect(classify).toHaveBeenCalledWith(["Parcel is late", "Late parcel again"]);
});

test("search says when nothing loaded is close to the query", async () => {
  const searchIndex = { messages: ["Love the phone"], embeddings: [[0, 1]] };

  const result = await runTool("search", { query: "slow delivery" }, analysers({ searchIndex }));

  expect(result.split("\n")[0]).toBe(
    "0 of the 1 loaded messages are at 0.30 similarity or closer, so the ones below are only loosely related.",
  );
});

test("search explains how to load messages when there are none", async () => {
  expect(await runTool("search", { query: "refunds" }, analysers())).toMatch(
    /^No messages are loaded/,
  );
});

test("totals counts every loaded message and the groups that came with them", async () => {
  const searchIndex = {
    messages: ["It broke.", "It broke again."],
    embeddings: [
      [1, 0],
      [1, 0],
    ],
    beside: { days: null, columns: [{ column: "team", values: ["App", "Shop"] }] },
  };
  const readEmotions = vi.fn(async (texts: string[]) => texts.map(() => []));

  const result = await runTool("totals", {}, analysers({ searchIndex, readEmotions }));

  expect(result).toMatch(
    /^All 2 loaded messages by top label: 0 positive, 0 neutral, 2 negative\./,
  );
  expect(result).toContain("App (1): positive 0.0%");
});

test("totals explains how to load messages when there are none", async () => {
  expect(await runTool("totals", {}, analysers())).toMatch(/^No messages are loaded/);
});

test("themes groups the loaded messages and scores each group", async () => {
  const searchIndex = {
    messages: ["Parcel is late", "Love the phone", "Late parcel again", "My parcel never came"],
    embeddings: [
      [1, 0],
      [0, 1],
      [1, 0],
      [1, 0],
    ],
  };
  const classify = vi.fn(async (texts: string[]) =>
    texts.map((text) => (text.includes("never") ? POSITIVE : NEGATIVE)),
  );

  const models = analysers({ classify, searchIndex });
  const result = await runTool("themes", {}, models);

  expect(models.groupByMeaning).toHaveBeenCalledWith(searchIndex.embeddings);
  expect(result.split("\n")).toEqual([
    "Largest themes among the 4 loaded messages:",
    '1. parcel, late: 3 messages, positive 33.3%, neutral 0.0%, negative 66.7% by top label. Typical: "Parcel is late"',
  ]);
});

test("themes says when the loaded messages share none", async () => {
  const searchIndex = {
    messages: ["Parcel is late", "Love the phone"],
    embeddings: [
      [1, 0],
      [0, 1],
    ],
  };

  expect(await runTool("themes", {}, analysers({ searchIndex }))).toMatch(
    /^No themes found among the 2 loaded messages/,
  );
});

test("themes explains how to load messages when there are none", async () => {
  expect(await runTool("themes", {}, analysers())).toMatch(/^No messages are loaded/);
});

test("refuses a tool it does not have without touching a model", async () => {
  const models = analysers();

  expect(await runTool("constructor", { text: "hello" }, models)).toBe(
    "There is no tool called constructor.",
  );
  expect(models.classify).not.toHaveBeenCalled();
});

test("asks for the input a tool needs", async () => {
  expect(await runTool("classify", { text: "  " }, analysers())).toBe("This tool needs: text.");
  expect(await runTool("compare", { before: "It is late." }, analysers())).toBe(
    "This tool needs: before, after.",
  );
  expect(await runTool("search", { text: "refunds" }, analysers())).toBe("This tool needs: query.");
});

test("reports a failing model as a result instead of throwing", async () => {
  const classify = vi.fn(async () => {
    throw new Error("The model could not load.");
  });

  expect(await runTool("classify", { text: "hello" }, analysers({ classify }))).toBe(
    "The tool could not run: The model could not load.",
  );
});

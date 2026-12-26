import { expect, test, vi } from "vitest";
import { quotedText, runCalls, toolsFor } from "./measureOnly";
import type { AgentEvent } from "./runAgent";

test("reads the text between straight or curly double quotes", () => {
  expect(quotedText('Explain this: "It broke again."')).toBe("It broke again.");
  expect(quotedText("Explain this: \u201cIt broke again.\u201d")).toBe("It broke again.");
});

test("keeps quotes that sit inside the quoted text", () => {
  expect(quotedText('Score "She said "never again" and left." please')).toBe(
    'She said "never again" and left.',
  );
});

test("finds no text when nothing is quoted or the quotes are empty", () => {
  expect(quotedText("What are people unhappy about?")).toBeNull();
  expect(quotedText('Score " " for me')).toBeNull();
});

test("runs every text tool on the quoted text", () => {
  const calls = toolsFor('Why is "It broke." negative?', true);

  expect(calls.map((call) => call.name)).toEqual([
    "classify",
    "emotions",
    "sentences",
    "word_impact",
  ]);
  expect(calls.every((call) => call.input.text === "It broke.")).toBe(true);
});

test("counts, searches and groups the loaded messages when nothing is quoted", () => {
  expect(toolsFor("What are people unhappy about?", true)).toEqual([
    { name: "totals", input: {} },
    { name: "search", input: { query: "What are people unhappy about?" } },
    { name: "themes", input: {} },
  ]);
});

test("has nothing to run without quoted text or loaded messages", () => {
  expect(toolsFor("What are people unhappy about?", false)).toEqual([]);
});

test("reports each call as a step that starts and then finishes, in order", async () => {
  const events: AgentEvent[] = [];
  const runTool = vi.fn(async (name: string) => `${name} done`);

  await runCalls(toolsFor('"Hi"', false).slice(0, 2), runTool, (event) => events.push(event));

  expect(events).toEqual([
    { type: "tool-started", id: "measure-0", name: "classify", input: { text: "Hi" } },
    { type: "tool-finished", id: "measure-0", output: "classify done" },
    { type: "tool-started", id: "measure-1", name: "emotions", input: { text: "Hi" } },
    { type: "tool-finished", id: "measure-1", output: "emotions done" },
  ]);
});

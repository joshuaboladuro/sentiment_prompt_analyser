import { expect, test } from "vitest";
import { TOOLS } from "@/agent/tools";
import requests from "./toolRequests.json";
import { choseRight, scoreToolUse, type ToolRun } from "./toolUse";

const REQUEST = 'Score "The tea was cold."';
const SCORES = "positive 5.0%, neutral 20.0%, negative 75.0%";

const scored: ToolRun = {
  request: REQUEST,
  wants: "classify",
  steps: [{ tool: "classify", input: { text: "The tea was cold." }, output: SCORES }],
  answer: "It reads 75.0% negative.",
};
const greeted: ToolRun = { request: "Hello", wants: null, steps: [], answer: "Hello." };

test("needs the wanted tool, or none at all when no tool is wanted", () => {
  expect(choseRight(scored)).toBe(true);
  expect(choseRight({ ...scored, wants: "emotions" })).toBe(false);
  expect(choseRight(greeted)).toBe(true);
  expect(choseRight({ ...greeted, steps: scored.steps })).toBe(false);
});

test("counts right choices for each tool and names what was used instead", () => {
  const { rightTool, kinds } = scoreToolUse([scored, { ...scored, steps: [] }, greeted]);

  expect(rightTool).toBe(0.6667);
  expect(kinds).toEqual([
    { tool: "classify", requests: 2, right: 1, instead: "no tool" },
    { tool: "no tool", requests: 1, right: 1, instead: null },
  ]);
});

test("tells a chat that used extra tools from one that went straight to the right one", () => {
  const extra = { tool: "emotions", input: { text: "The tea was cold." }, output: "sadness 40.0%" };
  const busy = { ...scored, steps: [...scored.steps, extra] };

  const { rightTool, onlyRightTool } = scoreToolUse([scored, busy]);

  expect(rightTool).toBe(1);
  expect(onlyRightTool).toBe(0.5);
});

test("notices a text that was changed before it was measured", () => {
  const changed = {
    ...scored,
    steps: [{ ...scored.steps[0], input: { text: "The tea was very cold." } }],
  };

  expect(scoreToolUse([scored, changed]).copiedExactly).toEqual({ texts: 2, share: 0.5 });
});

test("lets a chat measure loaded messages that the request never quoted", () => {
  const loaded = { ...scored, request: "How do my messages about tea read?" };

  expect(scoreToolUse([loaded]).copiedExactly).toEqual({ texts: 0, share: null });
});

test("notices a figure that no tool gave", () => {
  const invented = { ...scored, answer: "It reads 81.5% negative." };

  expect(scoreToolUse([scored, invented]).figuresHold).toEqual({ answers: 2, share: 0.5 });
});

test("leaves unfinished chats out of the figure check", () => {
  const { answered, figuresHold } = scoreToolUse([{ ...scored, answer: null }]);

  expect(answered).toBe(0);
  expect(figuresHold).toEqual({ answers: 0, share: null });
});

test("asks for every tool the chat has", () => {
  const wanted = new Set(requests.map(({ wants }) => wants));

  expect(TOOLS.map(({ name }) => name).filter((name) => !wanted.has(name))).toEqual([]);
});

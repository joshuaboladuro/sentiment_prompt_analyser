import { expect, test, vi } from "vitest";
import { MAX_BLOCKS_PER_MESSAGE, MAX_STEPS, MAX_TEXT_LENGTH } from "./limits";
import { parseMessages, type AgentMessage, type Block } from "./messages";
import type { AgentResponse } from "./protocol";
import { runAgent, type AgentEvent } from "./runAgent";

type ModelTurn = Extract<AgentResponse, { status: "ok" }>;

function turn(content: Block[], stopReason: string, visitorCallsLeft = 20): ModelTurn {
  return { status: "ok", content, stopReason, visitorCallsLeft };
}

function toolCall(id: string, text: string): Block {
  return { type: "tool_use", id, name: "classify", input: { text } };
}

const ANSWER = turn([{ type: "text", text: "It reads as negative." }], "end_turn");

/** Answers each request with the next scripted turn and keeps a copy of what was sent. */
function scripted(...turns: AgentResponse[]) {
  const sent: AgentMessage[][] = [];
  const send = vi.fn(async (messages: AgentMessage[]) => {
    sent.push(structuredClone(messages));
    return turns[sent.length - 1];
  });
  return { send, sent };
}

function hooks(send: (messages: AgentMessage[]) => Promise<AgentResponse>) {
  const events: AgentEvent[] = [];
  return {
    events,
    send,
    runTool: vi.fn(async (name: string) => `${name} result`),
    onEvent: (event: AgentEvent) => events.push(event),
  };
}

test("returns the answer when the model needs no tools", async () => {
  const { send, sent } = scripted(ANSWER);
  const run = hooks(send);

  expect(await runAgent("Is this negative?", run)).toEqual({
    status: "answered",
    text: "It reads as negative.",
  });
  expect(sent[0]).toEqual([
    { role: "user", content: [{ type: "text", text: "Is this negative?" }] },
  ]);
  expect(run.runTool).not.toHaveBeenCalled();
});

test("runs the tool the model asks for and sends the result back", async () => {
  const asking = turn(
    [{ type: "text", text: "Let me measure it." }, toolCall("call_1", "It broke.")],
    "tool_use",
  );
  const { send, sent } = scripted(asking, ANSWER);
  const run = hooks(send);

  await runAgent("Score this: It broke.", run);

  expect(run.runTool).toHaveBeenCalledWith("classify", { text: "It broke." });
  expect(sent[1].slice(1)).toEqual([
    { role: "assistant", content: asking.content },
    {
      role: "user",
      content: [{ type: "tool_result", tool_use_id: "call_1", content: "classify result" }],
    },
  ]);
});

test("reports each tool as it starts and finishes, and the calls left", async () => {
  const { send } = scripted(
    turn([toolCall("call_1", "It broke.")], "tool_use", 12),
    turn([{ type: "text", text: "Done." }], "end_turn", 11),
  );
  const run = hooks(send);

  await runAgent("Score this: It broke.", run);

  expect(run.events).toEqual([
    { type: "calls-left", count: 12 },
    { type: "tool-started", id: "call_1", name: "classify", input: { text: "It broke." } },
    { type: "tool-finished", id: "call_1", output: "classify result" },
    { type: "calls-left", count: 11 },
  ]);
});

test("answers several tool calls from one turn in a single message", async () => {
  const { send, sent } = scripted(
    turn([toolCall("a", "One."), toolCall("b", "Two.")], "tool_use"),
    ANSWER,
  );

  await runAgent("Compare these.", hooks(send));

  expect(sent[1][2].content).toEqual([
    { type: "tool_result", tool_use_id: "a", content: "classify result" },
    { type: "tool_result", tool_use_id: "b", content: "classify result" },
  ]);
});

test("stops with the reason when the route starts resting part way through", async () => {
  const { send } = scripted(turn([toolCall("a", "One.")], "tool_use"), {
    status: "resting",
    reason: "visitor-limit",
  });

  expect(await runAgent("Score this.", hooks(send))).toEqual({
    status: "resting",
    reason: "visitor-limit",
  });
});

test("passes on the reason a request was refused", async () => {
  const { send } = scripted({ status: "invalid", message: "Text is longer than 2000 characters." });

  expect(await runAgent("Score this.", hooks(send))).toEqual({
    status: "failed",
    message: "Text is longer than 2000 characters.",
  });
});

test("fails when the model stops without saying anything", async () => {
  const { send } = scripted(turn([], "max_tokens"));

  expect((await runAgent("Score this.", hooks(send))).status).toBe("failed");
});

test("gives up after the step limit, and every request stays within the route's limits", async () => {
  const send = vi.fn(async (messages: AgentMessage[]) => {
    parseMessages({ messages });
    return turn([toolCall(`call_${messages.length}`, "Again.")], "tool_use");
  });

  const outcome = await runAgent("Keep going.", hooks(send));

  expect(send).toHaveBeenCalledTimes(MAX_STEPS);
  expect(outcome).toMatchObject({ status: "failed", message: expect.stringContaining("6 steps") });
});

test("sends the model's own words back in a form the route accepts", async () => {
  const wordy = turn(
    [
      { type: "text", text: "" },
      { type: "text", text: "x".repeat(MAX_TEXT_LENGTH + 500) },
      toolCall("a", "One."),
    ],
    "tool_use",
  );
  const { send, sent } = scripted(wordy, ANSWER);

  await runAgent("Score this.", hooks(send));

  expect(() => parseMessages({ messages: sent[1] })).not.toThrow();
  expect(sent[1][1].content).toHaveLength(2);
});

test("puts the previous request and answer in front of a follow up", async () => {
  const { send, sent } = scripted(ANSWER);
  const previous = { prompt: "Score this: It broke.", answer: "It reads as negative." };

  await runAgent("Now make it kinder.", { ...hooks(send), previous });

  expect(sent[0]).toEqual([
    { role: "user", content: [{ type: "text", text: "Score this: It broke." }] },
    { role: "assistant", content: [{ type: "text", text: "It reads as negative." }] },
    { role: "user", content: [{ type: "text", text: "Now make it kinder." }] },
  ]);
});

test("a follow up stops a step sooner so the conversation still fits", async () => {
  const send = vi.fn(async (messages: AgentMessage[]) => {
    parseMessages({ messages });
    return turn([toolCall(`call_${messages.length}`, "Again.")], "tool_use");
  });
  const previous = { prompt: "x".repeat(MAX_TEXT_LENGTH), answer: "y".repeat(MAX_TEXT_LENGTH + 1) };

  const outcome = await runAgent("Keep going.", { ...hooks(send), previous });

  expect(send).toHaveBeenCalledTimes(MAX_STEPS - 1);
  expect(outcome).toMatchObject({ message: expect.stringContaining("5 steps") });
});

test("runs no more tools at once than the route takes back", async () => {
  const eager = Array.from({ length: MAX_BLOCKS_PER_MESSAGE + 3 }, (_, index) =>
    toolCall(`call_${index}`, "It broke."),
  );
  const { send, sent } = scripted(turn(eager, "tool_use"), ANSWER);
  const run = hooks(send);

  await runAgent("Score it every way you can", run);

  expect(run.runTool).toHaveBeenCalledTimes(MAX_BLOCKS_PER_MESSAGE);
  expect(() => parseMessages({ messages: sent[1] })).not.toThrow();
});

test("measures a rewrite that the answer gives in other words than the model compared", async () => {
  const input = { before: "You are late.", after: "Are you running late?" };
  const { send } = scripted(
    turn([{ type: "tool_use", id: "call_1", name: "compare", input }], "tool_use"),
    turn([{ type: "text", text: 'Try "Is everything all right?"' }], "end_turn"),
  );
  const run = hooks(send);

  await runAgent('Make this kinder: "You are late."', run);

  expect(run.runTool).toHaveBeenLastCalledWith("compare", {
    before: "You are late.",
    after: "Is everything all right?",
  });
  expect(send).toHaveBeenCalledTimes(2);
});

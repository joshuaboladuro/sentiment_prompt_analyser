// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";
import { askModel, toChatMessages, type ModelRequest } from "./gateway";
import type { Provider } from "./provider";
import { TOOLS } from "./tools";

const PROVIDER: Provider = {
  url: "https://models.example/v1",
  key: "test-token",
  takesReasoning: true,
};

const REQUEST: ModelRequest = {
  model: "openai/gpt-oss-20b",
  system: "Help.",
  messages: [{ role: "user", content: [{ type: "text", text: "Score this" }] }],
  maxTokens: 600,
  tools: TOOLS,
};

function stubReply(message: object) {
  const fetchMock = vi.fn().mockResolvedValue(
    Response.json({
      choices: [{ message }],
      usage: { prompt_tokens: 120, completion_tokens: 30 },
    }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

test("sends one capped request with the tool list", async () => {
  const fetchMock = stubReply({ content: "Done." });

  await askModel(REQUEST, PROVIDER);

  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe("https://models.example/v1/chat/completions");
  const body = JSON.parse(init.body);
  expect(init.headers.authorization).toBe("Bearer test-token");
  expect(body).toMatchObject({ model: REQUEST.model, max_tokens: 600 });
  expect(body.messages).toEqual([
    { role: "system", content: "Help." },
    { role: "user", content: "Score this" },
  ]);
  expect(body.tools).toHaveLength(TOOLS.length);
});

test("returns the text and what it used", async () => {
  stubReply({ content: "<think>Hmm, let me see.</think>\nIt reads negative." });

  expect(await askModel(REQUEST, PROVIDER)).toEqual({
    content: [{ type: "text", text: "It reads negative." }],
    stopReason: "end_turn",
    tokens: { input: 120, output: 30 },
  });
});

test("drops working that was closed but never opened", async () => {
  stubReply({ content: "Okay, let me look.\n</think>\n\nIt reads negative." });

  const { content } = await askModel(REQUEST, PROVIDER);

  expect(content).toEqual([{ type: "text", text: "It reads negative." }]);
});

test("returns tool calls, even when their arguments are not JSON", async () => {
  stubReply({
    content: null,
    tool_calls: [
      { id: "a", type: "function", function: { name: "classify", arguments: '{"text":"hi"}' } },
      { id: "b", type: "function", function: { name: "themes", arguments: "oops" } },
    ],
  });

  const reply = await askModel(REQUEST, PROVIDER);

  expect(reply.stopReason).toBe("tool_use");
  expect(reply.content).toEqual([
    { type: "tool_use", id: "a", name: "classify", input: { text: "hi" } },
    { type: "tool_use", id: "b", name: "themes", input: {} },
  ]);
});

test("throws when the gateway refuses the request", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("busy", { status: 429 })));

  await expect(askModel(REQUEST, PROVIDER)).rejects.toThrow("HTTP 429: busy");
});

test("turns tool calls and their results into chat messages", () => {
  expect(
    toChatMessages({
      role: "assistant",
      content: [{ type: "tool_use", id: "a", name: "classify", input: { text: "hi" } }],
    }),
  ).toEqual([
    {
      role: "assistant",
      content: "",
      tool_calls: [
        { id: "a", type: "function", function: { name: "classify", arguments: '{"text":"hi"}' } },
      ],
    },
  ]);
  expect(
    toChatMessages({
      role: "user",
      content: [{ type: "tool_result", tool_use_id: "a", content: "negative 80.0%" }],
    }),
  ).toEqual([{ role: "tool", tool_call_id: "a", content: "negative 80.0%" }]);
});

// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";
import { askClaude } from "./claude";
import { MAX_OUTPUT_TOKENS, MODEL } from "./limits";
import type { AgentMessage } from "./messages";
import { TOOLS } from "./tools";

const MESSAGES: AgentMessage[] = [
  { role: "user", content: [{ type: "text", text: "Score this" }] },
];

function stubFetch(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

test("sends one capped request with the tool list", async () => {
  const fetchMock = stubFetch(Response.json({ content: [], stop_reason: "end_turn" }));

  await askClaude(MESSAGES, "test-key");

  const [url, init] = fetchMock.mock.calls[0];
  const body = JSON.parse(init.body);
  expect(url).toBe("https://api.anthropic.com/v1/messages");
  expect(init.headers["x-api-key"]).toBe("test-key");
  expect(body).toMatchObject({ model: MODEL, max_tokens: MAX_OUTPUT_TOKENS, messages: MESSAGES });
  expect(body.tools).toEqual(TOOLS);
  expect(init.body).not.toContain("test-key");
});

test("returns the model's turn and why it stopped", async () => {
  const content = [{ type: "tool_use", id: "call_1", name: "classify", input: { text: "hi" } }];
  stubFetch(Response.json({ content, stop_reason: "tool_use" }));

  expect(await askClaude(MESSAGES, "test-key")).toEqual({ content, stopReason: "tool_use" });
});

test("throws when the API refuses the request", async () => {
  stubFetch(new Response("overloaded", { status: 529 }));

  await expect(askClaude(MESSAGES, "test-key")).rejects.toThrow("HTTP 529");
});

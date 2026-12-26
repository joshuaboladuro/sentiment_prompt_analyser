// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import * as agentRoute from "@/app/api/agent/route";
import * as answerRoute from "@/app/api/answer/route";
import { DAILY_CALLS, MAX_TEXT_LENGTH, VISITOR_DAILY_CALLS } from "./limits";
import type { Usage } from "./usage";

const stored = vi.hoisted(() => ({ usage: { total: 0, visitors: {} } as Usage, broken: false }));

vi.mock("./blobUsageStore", () => ({
  hasBlobStore: () => true,
  blobUsageStore: {
    async read() {
      if (stored.broken) throw new Error("The store is down.");
      return { usage: stored.usage, version: "1" };
    },
    async write(_day: string, usage: Usage) {
      stored.usage = usage;
      return true;
    },
  },
}));

const CHAT = { messages: [{ role: "user", content: [{ type: "text", text: "Score it" }] }] };
const QUESTION = {
  model: "mistral/ministral-3b",
  question: "What goes wrong?",
  passages: ["The parcel was late."],
  memories: [],
};

function post(body: unknown): Request {
  return new Request("https://example.com/api", {
    method: "POST",
    headers: { "x-forwarded-for": "203.0.113.7" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** Stands in for the gateway, answering every request the same way. */
function stubGateway(reply: () => Response) {
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => reply());
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const answered = () =>
  Response.json({
    choices: [{ message: { content: "Late [1]." } }],
    usage: { prompt_tokens: 1000, completion_tokens: 100 },
  });

beforeEach(() => {
  stored.usage = { total: 0, visitors: {} };
  stored.broken = false;
  vi.stubEnv("MODEL_API_KEY", "test-token");
  vi.stubEnv("VISITOR_HASH_SECRET", "test-secret");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("answers a chat turn and counts it", async () => {
  stubGateway(answered);

  const response = await agentRoute.POST(post(CHAT));

  expect(await response.json()).toEqual({
    status: "ok",
    content: [{ type: "text", text: "Late [1]." }],
    stopReason: "end_turn",
    visitorCallsLeft: VISITOR_DAILY_CALLS - 1,
  });
  expect(stored.usage.total).toBe(1);
});

test("answers a lab question with its cost and time", async () => {
  stubGateway(answered);

  const body = await (await answerRoute.POST(post(QUESTION))).json();

  expect(body).toMatchObject({ status: "ok", answer: "Late [1].", tokens: 1100 });
  expect(body.dollars).toBeCloseTo(0.00011);
  expect(body.milliseconds).toBeGreaterThanOrEqual(0);
});

test.each([
  ["chat", agentRoute, CHAT],
  ["lab", answerRoute, QUESTION],
])(
  "rests without calling a model once the day's calls are used, %s",
  async (_name, route, body) => {
    stored.usage = { total: DAILY_CALLS, visitors: {} };
    const gateway = stubGateway(answered);

    const response = await route.POST(post(body));

    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ status: "resting", reason: "daily-cap" });
    expect(gateway).not.toHaveBeenCalled();
  },
);

test.each([
  ["chat", agentRoute, CHAT],
  ["lab", answerRoute, QUESTION],
])("makes no call it cannot count, %s", async (_name, route, body) => {
  stored.broken = true;
  const gateway = stubGateway(answered);

  const response = await route.POST(post(body));

  expect(await response.json()).toEqual({ status: "resting", reason: "unavailable" });
  expect(gateway).not.toHaveBeenCalled();
});

test("stops one visitor at their own limit", async () => {
  stubGateway(answered);
  for (let call = 0; call < VISITOR_DAILY_CALLS; call++) await agentRoute.POST(post(CHAT));

  const response = await answerRoute.POST(post(QUESTION));

  expect(await response.json()).toEqual({ status: "resting", reason: "visitor-limit" });
});

test.each([
  ["a body that is not JSON", agentRoute, "{"],
  ["a model that is not on the list", agentRoute, { ...CHAT, model: "someone/expensive" }],
  [
    "a text that is too long",
    agentRoute,
    {
      messages: [
        { role: "user", content: [{ type: "text", text: "x".repeat(MAX_TEXT_LENGTH + 1) }] },
      ],
    },
  ],
  ["a question with no passages", answerRoute, { ...QUESTION, passages: [] }],
])("refuses %s before counting a call", async (_name, route, body) => {
  const gateway = stubGateway(answered);

  const response = await route.POST(post(body));

  expect(response.status).toBe(400);
  expect((await response.json()).status).toBe("invalid");
  expect(gateway).not.toHaveBeenCalled();
  expect(stored.usage.total).toBe(0);
});

test("names a model that is busy so another can be picked", async () => {
  stubGateway(() => new Response("slow down", { status: 429 }));

  const { status, message } = await (await answerRoute.POST(post(QUESTION))).json();

  expect(status).toBe("invalid");
  expect(message).toContain("Ministral 3B");
});

test("rests when no secret is set", async () => {
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("VISITOR_HASH_SECRET", "");

  const response = agentRoute.GET(new Request("https://example.com/api/agent"));

  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ status: "resting", reason: "not-configured" });
});

// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { GatewayError } from "@/agent/gatewayError";
import { DAILY_CALLS, VISITOR_DAILY_CALLS } from "@/agent/limits";
import { DEFAULT_MODEL } from "@/agent/models";
import { TOOLS } from "@/agent/tools";
import type { Usage } from "@/agent/usage";
import { GET, POST } from "./route";

const mocks = vi.hoisted(() => ({
  stored: { total: 0, visitors: {} as Record<string, number> },
  storeFails: false,
  askModel: vi.fn(),
}));

vi.mock("@/agent/gateway", () => ({ askModel: mocks.askModel }));
vi.mock("@/agent/blobUsageStore", () => ({
  hasBlobStore: () => Boolean(process.env.BLOB_STORE_ID),
  blobUsageStore: {
    async read() {
      if (mocks.storeFails) throw new Error("store offline");
      return { usage: mocks.stored, version: "v1" };
    },
    async write(_day: string, usage: Usage) {
      mocks.stored = usage;
      return true;
    },
  },
}));

const QUESTION = {
  messages: [{ role: "user", content: [{ type: "text", text: "Why negative?" }] }],
};
const CHECK = new Request("https://example.test/api/agent");
const ANSWER = {
  content: [{ type: "text", text: "Because of the word broke." }],
  stopReason: "end_turn",
};

function post(body: unknown): Promise<Response> {
  return POST(
    new Request("https://example.test/api/agent", {
      method: "POST",
      headers: { "x-forwarded-for": "203.0.113.9" },
      body: JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  vi.stubEnv("MODEL_API_KEY", "test-key");
  vi.stubEnv("VISITOR_HASH_SECRET", "test-secret");
  vi.stubEnv("BLOB_STORE_ID", "store_test");
  vi.spyOn(console, "error").mockImplementation(() => {});
  mocks.stored = { total: 0, visitors: {} };
  mocks.storeFails = false;
  mocks.askModel.mockReset().mockResolvedValue(ANSWER);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

test("answers and counts the call", async () => {
  const response = await post(QUESTION);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    status: "ok",
    ...ANSWER,
    visitorCallsLeft: VISITOR_DAILY_CALLS - 1,
  });
  expect(mocks.askModel).toHaveBeenCalledWith(
    expect.objectContaining({ model: DEFAULT_MODEL, messages: QUESTION.messages, tools: TOOLS }),
    expect.objectContaining({ key: "test-key" }),
  );
  expect(mocks.stored.total).toBe(1);
});

test("stores a hash for the visitor, not their address", async () => {
  await post(QUESTION);

  const [visitor] = Object.keys(mocks.stored.visitors);
  expect(visitor).toMatch(/^[0-9a-f]{16}$/);
});

test("rests when there is no way to sign in to the gateway", async () => {
  vi.stubEnv("MODEL_API_KEY", "");

  const response = await post(QUESTION);

  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ status: "resting", reason: "not-configured" });
  expect(mocks.askModel).not.toHaveBeenCalled();
});

test("rests when a host with many copies has no store to count calls in", async () => {
  vi.stubEnv("VERCEL", "1");
  vi.stubEnv("BLOB_STORE_ID", "");

  expect((await post(QUESTION)).status).toBe(503);
  expect(GET(CHECK).status).toBe(503);
  expect(mocks.askModel).not.toHaveBeenCalled();
});

test("reports ready when the key and the store are both set", async () => {
  expect(await GET(CHECK).json()).toEqual({ status: "ready" });
});

test("refuses a malformed request without counting it", async () => {
  const response = await post({ prompt: "hello" });

  expect(response.status).toBe(400);
  expect((await response.json()).status).toBe("invalid");
  expect(mocks.stored.total).toBe(0);
});

test("rests once the daily cap is reached", async () => {
  mocks.stored = { total: DAILY_CALLS, visitors: {} };

  const response = await post(QUESTION);

  expect(response.status).toBe(429);
  expect(await response.json()).toEqual({ status: "resting", reason: "daily-cap" });
  expect(mocks.askModel).not.toHaveBeenCalled();
});

test("rests for a visitor who has used their allowance", async () => {
  await post(QUESTION);
  const [visitor] = Object.keys(mocks.stored.visitors);
  mocks.stored.visitors[visitor] = VISITOR_DAILY_CALLS;
  mocks.askModel.mockClear();

  const response = await post(QUESTION);

  expect(await response.json()).toEqual({ status: "resting", reason: "visitor-limit" });
  expect(mocks.askModel).not.toHaveBeenCalled();
});

test("makes no call it cannot count", async () => {
  mocks.storeFails = true;

  const response = await post(QUESTION);

  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ status: "resting", reason: "unavailable" });
  expect(mocks.askModel).not.toHaveBeenCalled();
});

test("rests when the gateway fails", async () => {
  mocks.askModel.mockRejectedValue(new Error("The gateway answered with HTTP 529."));

  const response = await post(QUESTION);

  expect(await response.json()).toEqual({ status: "resting", reason: "unavailable" });
});

test("says so when the model is over its rate limit", async () => {
  mocks.askModel.mockRejectedValue(new GatewayError("limit reached", 429));

  const body = await (await post(QUESTION)).json();

  expect(body.status).toBe("invalid");
  expect(body.message).toContain("Try again in a minute");
});

test("signs in with the token Vercel adds to the request when no key is set", async () => {
  vi.stubEnv("MODEL_API_KEY", "");

  const response = await POST(
    new Request("https://example.test/api/agent", {
      method: "POST",
      headers: { "x-vercel-oidc-token": "signed-token" },
      body: JSON.stringify(QUESTION),
    }),
  );

  expect(response.status).toBe(200);
  expect(mocks.askModel).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ key: "signed-token" }),
  );
});

test("refuses a model that is not on the list without counting it", async () => {
  const response = await post({ ...QUESTION, model: "someone/expensive-model" });

  expect(response.status).toBe(400);
  expect(mocks.stored.total).toBe(0);
  expect(mocks.askModel).not.toHaveBeenCalled();
});

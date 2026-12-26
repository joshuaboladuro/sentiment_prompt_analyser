import { afterEach, expect, test, vi } from "vitest";
import { restingReason, sendTurn } from "./api";

function answerWith(body: unknown, status = 200) {
  const fetchMock = vi.fn(async () => Response.json(body, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

test("reports no reason to rest when the route is ready", async () => {
  answerWith({ status: "ready" });

  expect(await restingReason()).toBeNull();
});

test("passes on why the route is resting", async () => {
  answerWith({ status: "resting", reason: "not-configured" }, 503);

  expect(await restingReason()).toBe("not-configured");
});

test("treats a route that cannot be reached as resting", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

  expect(await restingReason()).toBe("unavailable");
  expect(await sendTurn([], "openai/gpt-oss-20b")).toEqual({
    status: "resting",
    reason: "unavailable",
  });
});

test("posts the conversation and returns the model's turn", async () => {
  const turn = { status: "ok", content: [], stopReason: "end_turn", visitorCallsLeft: 29 };
  const fetchMock = answerWith(turn);
  const messages = [{ role: "user" as const, content: [{ type: "text" as const, text: "Hi" }] }];

  expect(await sendTurn(messages, "openai/gpt-oss-20b")).toEqual(turn);
  const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("/api/agent");
  expect(JSON.parse(init.body as string)).toEqual({ model: "openai/gpt-oss-20b", messages });
});

test("returns a refusal as it is, even though the status is an error", async () => {
  answerWith({ status: "resting", reason: "visitor-limit" }, 429);

  expect(await sendTurn([], "openai/gpt-oss-20b")).toEqual({
    status: "resting",
    reason: "visitor-limit",
  });
});

test("treats an error page that is not JSON as resting", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("<html>Bad gateway</html>", { status: 502 })),
  );

  expect(await sendTurn([], "openai/gpt-oss-20b")).toEqual({
    status: "resting",
    reason: "unavailable",
  });
});

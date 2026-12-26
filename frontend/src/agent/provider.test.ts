// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { readProvider } from "./provider";

const SIGNED = new Headers({ "x-vercel-oidc-token": "signed-token" });

beforeEach(() => {
  vi.stubEnv("MODEL_API_URL", "");
  vi.stubEnv("MODEL_API_KEY", "");
});

afterEach(() => vi.unstubAllEnvs());

test("uses the provider and key it is given", () => {
  vi.stubEnv("MODEL_API_URL", "https://openrouter.ai/api/v1/");
  vi.stubEnv("MODEL_API_KEY", "my-key");

  expect(readProvider(new Headers())).toMatchObject({
    url: "https://openrouter.ai/api/v1",
    key: "my-key",
  });
});

test("never sends the host's token to another provider", () => {
  vi.stubEnv("MODEL_API_URL", "http://localhost:8000/v1");

  expect(readProvider(SIGNED)?.key).not.toBe("signed-token");
});

test("signs in with the host's token when no provider is set", () => {
  expect(readProvider(SIGNED)?.key).toBe("signed-token");
});

test("has no provider when nothing is set", () => {
  expect(readProvider(new Headers())).toBeNull();
});

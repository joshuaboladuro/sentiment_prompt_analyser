// @vitest-environment node
import { expect, test } from "vitest";
import { callerAddress, today, visitorKey } from "./visitor";

test("gives the same visitor the same key within a day", () => {
  expect(visitorKey("203.0.113.9", "2026-12-25", "secret")).toBe(
    visitorKey("203.0.113.9", "2026-12-25", "secret"),
  );
});

test("changes the key with the visitor, the day and the secret", () => {
  const key = visitorKey("203.0.113.9", "2026-12-25", "secret");

  expect(visitorKey("203.0.113.10", "2026-12-25", "secret")).not.toBe(key);
  expect(visitorKey("203.0.113.9", "2026-12-26", "secret")).not.toBe(key);
  expect(visitorKey("203.0.113.9", "2026-12-25", "other")).not.toBe(key);
});

test("never contains the address", () => {
  expect(visitorKey("203.0.113.9", "2026-12-25", "secret")).toMatch(/^[0-9a-f]{16}$/);
});

test("takes the first forwarded address as the caller", () => {
  const headers = new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" });

  expect(callerAddress(headers)).toBe("203.0.113.9");
  expect(callerAddress(new Headers())).toBe("unknown");
});

test("uses the UTC date as the day", () => {
  expect(today(new Date("2026-12-25T23:59:59Z"))).toBe("2026-12-25");
});

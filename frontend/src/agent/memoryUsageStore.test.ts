import { expect, test } from "vitest";
import { VISITOR_DAILY_CALLS } from "./limits";
import { memoryUsageStore } from "./memoryUsageStore";
import { claimCall } from "./usage";

test("counts calls made at the same time and stops at the visitor's limit", async () => {
  const claims = await Promise.all([1, 2, 3].map(() => claimCall(memoryUsageStore, "day", "me")));
  expect(claims.every(({ allowed }) => allowed)).toBe(true);

  for (let call = 3; call < VISITOR_DAILY_CALLS; call++) {
    await claimCall(memoryUsageStore, "day", "me");
  }

  expect(await claimCall(memoryUsageStore, "day", "me")).toEqual({
    allowed: false,
    reason: "visitor-limit",
  });
  expect((await claimCall(memoryUsageStore, "day", "somebody else")).allowed).toBe(true);
});

import { expect, test } from "vitest";
import { DAILY_CALLS, VISITOR_DAILY_CALLS } from "./limits";
import { claimCall, type Usage, type UsageStore } from "./usage";

const DAY = "2026-12-25";

/** Keeps usage in memory and counts versions the way a real store's ETag would. */
function memoryStore(days: Record<string, Usage> = {}) {
  const versions: Record<string, number> = {};
  const store: UsageStore = {
    async read(day) {
      const usage = days[day] ?? { total: 0, visitors: {} };
      return { usage, version: day in days ? String(versions[day] ?? 0) : null };
    },
    async write(day, usage, version) {
      const current = day in days ? String(versions[day] ?? 0) : null;
      if (version !== current) return false;
      days[day] = usage;
      versions[day] = (versions[day] ?? 0) + 1;
      return true;
    },
  };
  return { store, days };
}

test("counts a call against the visitor and the day", async () => {
  const { store, days } = memoryStore();

  const claim = await claimCall(store, DAY, "visitor-a");

  expect(claim).toEqual({ allowed: true, visitorCallsLeft: VISITOR_DAILY_CALLS - 1 });
  expect(days[DAY]).toEqual({ total: 1, visitors: { "visitor-a": 1 } });
});

test("refuses a visitor who has used their allowance, without counting the try", async () => {
  const used = { total: VISITOR_DAILY_CALLS, visitors: { "visitor-a": VISITOR_DAILY_CALLS } };
  const { store, days } = memoryStore({ [DAY]: used });

  expect(await claimCall(store, DAY, "visitor-a")).toEqual({
    allowed: false,
    reason: "visitor-limit",
  });
  expect(await claimCall(store, DAY, "visitor-b")).toMatchObject({ allowed: true });
  expect(days[DAY].visitors["visitor-a"]).toBe(VISITOR_DAILY_CALLS);
});

test("refuses everyone once the daily cap is reached", async () => {
  const { store } = memoryStore({ [DAY]: { total: DAILY_CALLS, visitors: {} } });

  expect(await claimCall(store, DAY, "visitor-a")).toEqual({ allowed: false, reason: "daily-cap" });
});

test("starts again on a new day", async () => {
  const { store } = memoryStore({ [DAY]: { total: DAILY_CALLS, visitors: {} } });

  expect(await claimCall(store, "2026-12-26", "visitor-a")).toMatchObject({ allowed: true });
});

test("reads again when another call was saved first", async () => {
  const { store, days } = memoryStore();
  const read = store.read;
  let interrupted = false;
  store.read = async (day) => {
    const stored = await read(day);
    if (!interrupted) {
      interrupted = true;
      await store.write(day, { total: 1, visitors: { "visitor-b": 1 } }, stored.version);
    }
    return stored;
  };

  await claimCall(store, DAY, "visitor-a");

  expect(days[DAY]).toEqual({ total: 2, visitors: { "visitor-b": 1, "visitor-a": 1 } });
});

test("gives up rather than make a call it cannot count", async () => {
  const { store } = memoryStore();
  store.write = async () => false;

  await expect(claimCall(store, DAY, "visitor-a")).rejects.toThrow("too busy");
});

import type { StoredUsage, UsageStore } from "./usage";

/** Shared through globalThis because each route is bundled with its own copy of this module. */
const shared = globalThis as typeof globalThis & { usageByDay?: Map<string, StoredUsage> };
const days = (shared.usageByDay ??= new Map());

/** Counts calls in memory, for a single server on your own machine. A restart clears them. */
export const memoryUsageStore: UsageStore = {
  async read(day) {
    return days.get(day) ?? { usage: { total: 0, visitors: {} }, version: null };
  },

  async write(day, usage, version) {
    const current = days.get(day)?.version ?? null;
    if (current !== version) return false;
    days.set(day, { usage, version: String(Number(current) + 1) });
    return true;
  },
};

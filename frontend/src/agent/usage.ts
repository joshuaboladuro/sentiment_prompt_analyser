import { DAILY_CALLS, VISITOR_DAILY_CALLS } from "./limits";

/** Calls made in one day. Only counts are kept, never anything a visitor typed. */
export interface Usage {
  total: number;
  visitors: Record<string, number>;
}

export interface StoredUsage {
  usage: Usage;
  /** Identifies what was read, or null when nothing is stored for the day yet. */
  version: string | null;
}

export interface UsageStore {
  read(day: string): Promise<StoredUsage>;
  /** Saves only if the stored version is still the one that was read. False when it is not. */
  write(day: string, usage: Usage, version: string | null): Promise<boolean>;
}

export type Claim =
  | { allowed: true; visitorCallsLeft: number }
  | { allowed: false; reason: "visitor-limit" | "daily-cap" };

/** A race counts three calls at once, so several writes may have to take turns. */
const WRITE_ATTEMPTS = 8;
const LONGEST_WAIT_MS = 120;

/**
 * Counts one call against the visitor and the day before it is made, so a call
 * that cannot be counted is never made. Throws when the store cannot be used.
 */
export async function claimCall(store: UsageStore, day: string, visitor: string): Promise<Claim> {
  for (let attempt = 0; attempt < WRITE_ATTEMPTS; attempt++) {
    const { usage, version } = await store.read(day);
    const used = usage.visitors[visitor] ?? 0;
    if (usage.total >= DAILY_CALLS) return { allowed: false, reason: "daily-cap" };
    if (used >= VISITOR_DAILY_CALLS) return { allowed: false, reason: "visitor-limit" };

    const next: Usage = {
      total: usage.total + 1,
      visitors: { ...usage.visitors, [visitor]: used + 1 },
    };
    if (await store.write(day, next, version)) {
      return { allowed: true, visitorCallsLeft: VISITOR_DAILY_CALLS - used - 1 };
    }
    await new Promise((resolve) => setTimeout(resolve, Math.random() * LONGEST_WAIT_MS));
  }
  throw new Error("The usage counter was too busy to record this call.");
}

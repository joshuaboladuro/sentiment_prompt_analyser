import { randomUUID } from "node:crypto";
import { blobUsageStore, hasBlobStore } from "./blobUsageStore";
import { memoryUsageStore } from "./memoryUsageStore";
import type { RestingReason } from "./protocol";
import { readProvider, type Provider } from "./provider";
import { claimCall, type UsageStore } from "./usage";
import { callerAddress, today, visitorKey } from "./visitor";

interface Settings {
  provider: Provider;
  visitorSecret: string;
  store: UsageStore;
}

/** Enough for counts that only last as long as this server does. */
const TEMPORARY_SECRET = randomUUID();

/**
 * On a host that runs many copies of the app, counts in memory would not add up,
 * so there it needs a shared store and a fixed secret or it makes no calls at all.
 */
function readCounter(): Pick<Settings, "visitorSecret" | "store"> | null {
  const visitorSecret = process.env.VISITOR_HASH_SECRET;
  if (visitorSecret && hasBlobStore()) return { visitorSecret, store: blobUsageStore };
  if (process.env.VERCEL) return null;
  return { visitorSecret: visitorSecret || TEMPORARY_SECRET, store: memoryUsageStore };
}

function readSettings(headers: Headers): Settings | null {
  const provider = readProvider(headers);
  const counter = readCounter();
  return provider && counter && { provider, ...counter };
}

export function isConfigured(headers: Headers): boolean {
  return readSettings(headers) !== null;
}

export type Access =
  | { allowed: true; provider: Provider; visitorCallsLeft: number }
  | { allowed: false; reason: RestingReason; status: number };

/** Counts one model call against the caller and hands over the provider to make it with. */
export async function claimAccess(headers: Headers): Promise<Access> {
  const settings = readSettings(headers);
  if (!settings) return { allowed: false, reason: "not-configured", status: 503 };

  const day = today();
  const visitor = visitorKey(callerAddress(headers), day, settings.visitorSecret);
  const claim = await claimCall(settings.store, day, visitor);
  return claim.allowed
    ? { allowed: true, provider: settings.provider, visitorCallsLeft: claim.visitorCallsLeft }
    : { allowed: false, reason: claim.reason, status: 429 };
}

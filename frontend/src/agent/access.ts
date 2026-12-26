import { blobUsageStore, hasBlobStore } from "./blobUsageStore";
import type { RestingReason } from "./protocol";
import { claimCall } from "./usage";
import { callerAddress, today, visitorKey } from "./visitor";

interface Settings {
  token: string;
  visitorSecret: string;
}

/**
 * Vercel signs a short lived token into every request, so a deployment needs no gateway key.
 * All three settings are required: without the counter there is no spending cap.
 */
function readSettings(headers: Headers): Settings | null {
  const token = process.env.AI_GATEWAY_API_KEY || headers.get("x-vercel-oidc-token");
  const visitorSecret = process.env.VISITOR_HASH_SECRET;
  return token && visitorSecret && hasBlobStore() ? { token, visitorSecret } : null;
}

export function isConfigured(headers: Headers): boolean {
  return readSettings(headers) !== null;
}

export type Access =
  | { allowed: true; token: string; visitorCallsLeft: number }
  | { allowed: false; reason: RestingReason; status: number };

/** Counts one model call against the caller and hands over the token to make it with. */
export async function claimAccess(headers: Headers): Promise<Access> {
  const settings = readSettings(headers);
  if (!settings) return { allowed: false, reason: "not-configured", status: 503 };

  const day = today();
  const visitor = visitorKey(callerAddress(headers), day, settings.visitorSecret);
  const claim = await claimCall(blobUsageStore, day, visitor);
  return claim.allowed
    ? { allowed: true, token: settings.token, visitorCallsLeft: claim.visitorCallsLeft }
    : { allowed: false, reason: claim.reason, status: 429 };
}

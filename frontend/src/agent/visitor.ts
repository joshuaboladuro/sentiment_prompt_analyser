import { createHmac } from "node:crypto";

/** Today's date in UTC, which is also when the allowances reset. */
export function today(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/**
 * A stand in for the visitor that cannot be turned back into their address.
 * The day is part of the hash so the same visitor gets a new key each day, and
 * the secret means the keys cannot be recomputed from a list of addresses.
 */
export function visitorKey(address: string, day: string, secret: string): string {
  return createHmac("sha256", secret).update(`${day}:${address}`).digest("hex").slice(0, 16);
}

/** The address Vercel reports for the caller. Callers with none share one allowance. */
export function callerAddress(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}

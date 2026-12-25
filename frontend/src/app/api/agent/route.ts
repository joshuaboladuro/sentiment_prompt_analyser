import { blobUsageStore, hasBlobStore } from "@/agent/blobUsageStore";
import { askClaude } from "@/agent/claude";
import { InvalidRequest, parseMessages } from "@/agent/messages";
import { claimCall } from "@/agent/usage";
import { callerAddress, today, visitorKey } from "@/agent/visitor";

// The answer depends on settings read at request time, so it must never be built ahead.
export const dynamic = "force-dynamic";

/** Why the AI features are not answering. The rest of the app never depends on this route. */
type RestingReason = "not-configured" | "visitor-limit" | "daily-cap" | "unavailable";

function resting(reason: RestingReason, status: number): Response {
  return Response.json({ status: "resting", reason }, { status });
}

/** The key and the counter store are both needed: without the counter there is no spending cap. */
function configuredKey(): string | null {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  return apiKey && hasBlobStore() ? apiKey : null;
}

/** Lets the page show the resting state without spending a call. */
export function GET(): Response {
  return configuredKey() ? Response.json({ status: "ready" }) : resting("not-configured", 503);
}

export async function POST(request: Request): Promise<Response> {
  const apiKey = configuredKey();
  if (!apiKey) return resting("not-configured", 503);

  let messages;
  try {
    messages = parseMessages(await request.json().catch(() => null));
  } catch (error) {
    if (error instanceof InvalidRequest) {
      return Response.json({ status: "invalid", message: error.message }, { status: 400 });
    }
    throw error;
  }

  try {
    const day = today();
    const visitor = visitorKey(callerAddress(request.headers), day, apiKey);
    const claim = await claimCall(blobUsageStore, day, visitor);
    if (!claim.allowed) return resting(claim.reason, 429);

    const reply = await askClaude(messages, apiKey);
    return Response.json({ status: "ok", ...reply, visitorCallsLeft: claim.visitorCallsLeft });
  } catch (error) {
    console.error("The agent route could not answer:", error);
    return resting("unavailable", 503);
  }
}

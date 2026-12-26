import { claimAccess, isConfigured } from "@/agent/access";
import { askModel } from "@/agent/gateway";
import { MAX_OUTPUT_TOKENS } from "@/agent/limits";
import { InvalidRequest, parseMessages } from "@/agent/messages";
import { DEFAULT_MODEL, findModel } from "@/agent/models";
import type { AgentResponse, RestingReason } from "@/agent/protocol";
import { SYSTEM_PROMPT, TOOLS } from "@/agent/tools";

// The answer depends on settings read at request time, so it must never be built ahead.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function answer(body: AgentResponse, status = 200): Response {
  return Response.json(body, { status });
}

function resting(reason: RestingReason, status: number): Response {
  return answer({ status: "resting", reason }, status);
}

/** Lets the page show the resting state without spending a call. */
export function GET(request: Request): Response {
  return isConfigured(request.headers)
    ? Response.json({ status: "ready" })
    : resting("not-configured", 503);
}

export async function POST(request: Request): Promise<Response> {
  if (!isConfigured(request.headers)) return resting("not-configured", 503);

  const body = await request.json().catch(() => null);
  const model = findModel(body?.model ?? DEFAULT_MODEL);
  let messages;
  try {
    if (!model) throw new InvalidRequest("That model is not on the list.");
    messages = parseMessages(body);
  } catch (error) {
    if (error instanceof InvalidRequest) {
      return answer({ status: "invalid", message: error.message }, 400);
    }
    throw error;
  }

  try {
    const access = await claimAccess(request.headers);
    if (!access.allowed) return resting(access.reason, access.status);

    const { content, stopReason } = await askModel(
      {
        model: model.id,
        system: SYSTEM_PROMPT,
        messages,
        maxTokens: MAX_OUTPUT_TOKENS,
        tools: TOOLS,
      },
      access.token,
    );
    return answer({
      status: "ok",
      content,
      stopReason,
      visitorCallsLeft: access.visitorCallsLeft,
    });
  } catch (error) {
    console.error("The agent route could not answer:", error);
    return resting("unavailable", 503);
  }
}

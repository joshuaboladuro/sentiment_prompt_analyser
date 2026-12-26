import type { AgentMessage } from "./messages";
import type { AgentResponse, RestingReason } from "./protocol";

const ROUTE = "/api/agent";
const UNREACHABLE: AgentResponse = { status: "resting", reason: "unavailable" };

/** Asks whether the AI features are switched on, without spending a call. Null when they are. */
export async function restingReason(): Promise<RestingReason | null> {
  try {
    const answer = await (await fetch(ROUTE)).json();
    return answer.status === "ready" ? null : (answer.reason ?? "unavailable");
  } catch {
    return "unavailable";
  }
}

/** Sends the conversation so far and returns the model's next turn. */
export async function sendTurn(messages: AgentMessage[], model: string): Promise<AgentResponse> {
  try {
    const response = await fetch(ROUTE, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model, messages }),
    });
    return await response.json();
  } catch {
    // A dropped connection or an error page instead of JSON both mean the route is not answering.
    return UNREACHABLE;
  }
}

import type { Block } from "./messages";

/** Why the AI features are not answering. The rest of the app never depends on them. */
export type RestingReason = "not-configured" | "visitor-limit" | "daily-cap" | "unavailable";

/** Everything the agent route can answer a request with. */
export type AgentResponse =
  | {
      status: "ok";
      content: Block[];
      /** "tool_use" when the model is waiting for tool results, "end_turn" when it has finished. */
      stopReason: string;
      visitorCallsLeft: number;
    }
  | { status: "resting"; reason: RestingReason }
  | { status: "invalid"; message: string };

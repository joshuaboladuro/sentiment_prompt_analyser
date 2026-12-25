import { MAX_OUTPUT_TOKENS, MODEL } from "./limits";
import type { AgentMessage, Block } from "./messages";
import { SYSTEM_PROMPT, TOOLS } from "./tools";

const API_URL = "https://api.anthropic.com/v1/messages";
const API_VERSION = "2023-06-01";

export interface Reply {
  content: Block[];
  /** "tool_use" when the model is waiting for tool results, "end_turn" when it has finished. */
  stopReason: string;
}

/** Sends one capped request to the Claude API and returns the model's turn. */
export async function askClaude(messages: AgentMessage[], apiKey: string): Promise<Reply> {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": API_VERSION,
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: MAX_OUTPUT_TOKENS,
      system: SYSTEM_PROMPT,
      tools: TOOLS,
      messages,
    }),
  });
  if (!response.ok) throw new Error(`The Claude API answered with HTTP ${response.status}.`);

  const reply = await response.json();
  return { content: reply.content, stopReason: reply.stop_reason };
}

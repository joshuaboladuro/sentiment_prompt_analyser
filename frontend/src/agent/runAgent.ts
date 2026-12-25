import { MAX_STEPS, MAX_TEXT_LENGTH } from "./limits";
import type { AgentMessage, Block, ToolResultBlock, ToolUseBlock } from "./messages";
import type { AgentResponse, RestingReason } from "./protocol";

export type AgentEvent =
  | { type: "tool-started"; id: string; name: string; input: Record<string, unknown> }
  | { type: "tool-finished"; id: string; output: string }
  | { type: "calls-left"; count: number };

export type Outcome =
  | { status: "answered"; text: string }
  | { status: "resting"; reason: RestingReason }
  | { status: "failed"; message: string };

interface Hooks {
  send: (messages: AgentMessage[]) => Promise<AgentResponse>;
  runTool: (name: string, input: Record<string, unknown>) => Promise<string>;
  onEvent: (event: AgentEvent) => void;
}

function isToolUse(block: Block): block is ToolUseBlock {
  return block.type === "tool_use";
}

function textOf(content: Block[]): string {
  return content
    .flatMap((block) => (block.type === "text" ? [block.text] : []))
    .join("\n\n")
    .trim();
}

/** The model's turn in a form the route accepts back: no empty or over long text. */
function replayable(content: Block[]): Block[] {
  return content.flatMap((block): Block[] => {
    if (block.type !== "text") return [block];
    return block.text ? [{ type: "text", text: block.text.slice(0, MAX_TEXT_LENGTH) }] : [];
  });
}

/**
 * Passes the visitor's request to the model, runs each tool it asks for in the
 * browser and hands the results back, until the model answers in words.
 */
export async function runAgent(
  prompt: string,
  { send, runTool, onEvent }: Hooks,
): Promise<Outcome> {
  const messages: AgentMessage[] = [{ role: "user", content: [{ type: "text", text: prompt }] }];

  for (let step = 0; step < MAX_STEPS; step++) {
    const turn = await send(messages);
    if (turn.status === "resting") return turn;
    if (turn.status === "invalid") return { status: "failed", message: turn.message };
    onEvent({ type: "calls-left", count: turn.visitorCallsLeft });

    const calls = turn.content.filter(isToolUse);
    if (turn.stopReason !== "tool_use" || calls.length === 0) {
      const text = textOf(turn.content);
      return text
        ? { status: "answered", text }
        : { status: "failed", message: "The model did not give an answer. Try asking again." };
    }

    const results: ToolResultBlock[] = [];
    for (const { id, name, input } of calls) {
      onEvent({ type: "tool-started", id, name, input });
      const output = await runTool(name, input);
      onEvent({ type: "tool-finished", id, output });
      results.push({ type: "tool_result", tool_use_id: id, content: output });
    }
    messages.push(
      { role: "assistant", content: replayable(turn.content) },
      { role: "user", content: results },
    );
  }

  return {
    status: "failed",
    message: `Stopped after ${MAX_STEPS} steps without a final answer. Try a narrower request.`,
  };
}

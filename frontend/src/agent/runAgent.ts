import { MAX_BLOCKS_PER_MESSAGE, MAX_MESSAGES, MAX_STEPS, MAX_TEXT_LENGTH } from "./limits";
import type { AgentMessage, Block, ToolResultBlock, ToolUseBlock } from "./messages";
import type { AgentResponse, RestingReason } from "./protocol";
import { comparisonToMake } from "./rewriteCheck";

export type AgentEvent =
  | { type: "tool-started"; id: string; name: string; input: Record<string, unknown> }
  | { type: "tool-finished"; id: string; output: string }
  | { type: "calls-left"; count: number };

export type Outcome =
  | { status: "answered"; text: string }
  | { status: "resting"; reason: RestingReason }
  | { status: "failed"; message: string };

/** The step that measures a rewrite the model gave in its answer without measuring it. */
export const ANSWER_CHECK_ID = "answer-check";

/** An earlier request and its answer, sent along so a follow up question makes sense. */
export interface Exchange {
  prompt: string;
  answer: string;
}

interface Hooks {
  previous?: Exchange;
  send: (messages: AgentMessage[]) => Promise<AgentResponse>;
  runTool: (name: string, input: Record<string, unknown>) => Promise<string>;
  onEvent: (event: AgentEvent) => void;
}

function textMessage(role: AgentMessage["role"], text: string): AgentMessage {
  return { role, content: [{ type: "text", text: text.slice(0, MAX_TEXT_LENGTH) }] };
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
  { previous, send, runTool, onEvent }: Hooks,
): Promise<Outcome> {
  const messages = [textMessage("user", prompt)];
  if (previous) {
    messages.unshift(
      textMessage("user", previous.prompt),
      textMessage("assistant", previous.answer),
    );
  }

  const steps: Pick<ToolUseBlock, "name" | "input">[] = [];
  async function runStep(id: string, name: string, input: Record<string, unknown>) {
    steps.push({ name, input });
    onEvent({ type: "tool-started", id, name, input });
    const output = await runTool(name, input);
    onEvent({ type: "tool-finished", id, output });
    return output;
  }

  // A follow up starts with two extra messages, so it reaches the route's limit a step sooner.
  let turns = 0;
  for (; turns < MAX_STEPS && messages.length <= MAX_MESSAGES; turns++) {
    const turn = await send(messages);
    if (turn.status === "resting") return turn;
    if (turn.status === "invalid") return { status: "failed", message: turn.message };
    onEvent({ type: "calls-left", count: turn.visitorCallsLeft });

    // A model may ask for more tools at once than the route takes back in one message.
    const content = turn.content.slice(0, MAX_BLOCKS_PER_MESSAGE);
    const calls = content.filter(isToolUse);
    if (turn.stopReason !== "tool_use" || calls.length === 0) {
      const text = textOf(turn.content);
      if (!text) {
        return { status: "failed", message: "The model did not give an answer. Try asking again." };
      }
      const unmeasured = comparisonToMake(prompt, steps, text);
      if (unmeasured) await runStep(ANSWER_CHECK_ID, "compare", unmeasured);
      return { status: "answered", text };
    }

    const results: ToolResultBlock[] = [];
    for (const { id, name, input } of calls) {
      results.push({
        type: "tool_result",
        tool_use_id: id,
        content: await runStep(id, name, input),
      });
    }
    messages.push(
      { role: "assistant", content: replayable(content) },
      { role: "user", content: results },
    );
  }

  return {
    status: "failed",
    message: `Stopped after ${turns} steps without a final answer. Try a narrower request.`,
  };
}

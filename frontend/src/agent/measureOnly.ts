import type { AgentEvent } from "./runAgent";

export interface ToolCall {
  name: string;
  input: Record<string, unknown>;
}

// Intent, topic and tone are left out: that tool downloads a 25.6 MB model nobody asked for.
const TEXT_TOOLS = ["classify", "emotions", "sentences", "word_impact"];
const QUOTED = /["\u201c]([\s\S]+)["\u201d]/;

export const NOTHING_TO_MEASURE =
  "Put the text to measure in double quotes, or load messages in the Search tab to count, search and group them.";

/** Everything between the first and last double quote, straight or curly. */
export function quotedText(request: string): string | null {
  const text = request.match(QUOTED)?.[1].trim();
  return text || null;
}

/**
 * The tools to run when there is no model to choose them: every text tool on the
 * quoted text, or the totals, a search and the themes when the request is about loaded messages.
 */
export function toolsFor(request: string, hasMessages: boolean): ToolCall[] {
  const text = quotedText(request);
  if (text !== null) return TEXT_TOOLS.map((name) => ({ name, input: { text } }));
  if (!hasMessages) return [];
  return [
    { name: "totals", input: {} },
    { name: "search", input: { query: request } },
    { name: "themes", input: {} },
  ];
}

/** Runs the calls one after another, reporting each as a step the way an agent run does. */
export async function runCalls(
  calls: ToolCall[],
  runTool: (name: string, input: Record<string, unknown>) => Promise<string>,
  onEvent: (event: AgentEvent) => void,
): Promise<void> {
  for (const [position, { name, input }] of calls.entries()) {
    const id = `measure-${position}`;
    onEvent({ type: "tool-started", id, name, input });
    onEvent({ type: "tool-finished", id, output: await runTool(name, input) });
  }
}

import { GatewayError } from "./gatewayError";
import type { AgentMessage, Block } from "./messages";
import type { TokenUse } from "./models";
import type { Provider } from "./provider";
import type { ToolDefinition } from "./tools";

const TIMEOUT_MS = 45_000;

export interface Reply {
  content: Block[];
  /** "tool_use" when the model is waiting for tool results, "end_turn" when it has finished. */
  stopReason: "tool_use" | "end_turn";
  tokens: TokenUse;
}

export interface ModelRequest {
  model: string;
  system: string;
  messages: AgentMessage[];
  maxTokens: number;
  tools?: ToolDefinition[];
}

interface ToolCall {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

type ChatMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string; tool_calls?: ToolCall[] }
  | { role: "tool"; tool_call_id: string; content: string };

function textOf(content: Block[]): string {
  return content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("\n\n");
}

/** Providers share the chat completions format, where each tool result is its own message. */
export function toChatMessages({ role, content }: AgentMessage): ChatMessage[] {
  const text = textOf(content);
  if (role === "assistant") {
    const calls = content.flatMap((block): ToolCall[] =>
      block.type === "tool_use"
        ? [
            {
              id: block.id,
              type: "function",
              function: { name: block.name, arguments: JSON.stringify(block.input) },
            },
          ]
        : [],
    );
    return [{ role, content: text, ...(calls.length > 0 && { tool_calls: calls }) }];
  }
  const results = content.flatMap((block): ChatMessage[] =>
    block.type === "tool_result"
      ? [{ role: "tool", tool_call_id: block.tool_use_id, content: block.content }]
      : [],
  );
  return text ? [...results, { role, content: text }] : results;
}

/** Small models sometimes write arguments that are not JSON. The tool then asks for what is missing. */
function readArguments(json: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(json);
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

/** Some models write their working first, closed by a think tag they do not always open. */
function withoutThinking(text: string): string {
  return text
    .replace(/^[\s\S]*<\/think>/, "")
    .replace(/<think>[\s\S]*$/, "")
    .trim();
}

/** Sends one capped request to the provider and returns the model's turn. */
export async function askModel(request: ModelRequest, provider: Provider): Promise<Reply> {
  const { model, system, messages, maxTokens, tools } = request;
  const response = await fetch(`${provider.url}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${provider.key}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      ...(provider.takesReasoning && { reasoning: { effort: "low" } }),
      messages: [{ role: "system", content: system }, ...messages.flatMap(toChatMessages)],
      ...(tools && {
        tools: tools.map(({ name, description, input_schema }) => ({
          type: "function",
          function: { name, description, parameters: input_schema },
        })),
      }),
    }),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new GatewayError(
      `The gateway answered ${model} with HTTP ${response.status}: ${detail}`,
      response.status,
    );
  }

  const { choices, usage } = await response.json();
  const message = choices[0].message;
  const calls: ToolCall[] = message.tool_calls ?? [];
  const text = withoutThinking(message.content ?? "");
  return {
    content: [
      ...(text ? [{ type: "text" as const, text }] : []),
      ...calls.map((call) => ({
        type: "tool_use" as const,
        id: call.id,
        name: call.function.name,
        input: readArguments(call.function.arguments),
      })),
    ],
    stopReason: calls.length > 0 ? "tool_use" : "end_turn",
    tokens: { input: usage?.prompt_tokens ?? 0, output: usage?.completion_tokens ?? 0 },
  };
}

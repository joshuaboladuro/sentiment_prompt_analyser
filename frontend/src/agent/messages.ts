import {
  MAX_BLOCKS_PER_MESSAGE,
  MAX_MESSAGES,
  MAX_REQUEST_LENGTH,
  MAX_TEXT_LENGTH,
  MAX_TOOL_INPUT_LENGTH,
} from "./limits";

export interface TextBlock {
  type: "text";
  text: string;
}

export interface ToolUseBlock {
  type: "tool_use";
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export interface ToolResultBlock {
  type: "tool_result";
  tool_use_id: string;
  content: string;
}

export type Block = TextBlock | ToolUseBlock | ToolResultBlock;

export interface AgentMessage {
  role: "user" | "assistant";
  content: Block[];
}

/** Thrown for a request the route should refuse without spending a call. */
export class InvalidRequest extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function shortText(value: unknown, what: string, longest = MAX_TEXT_LENGTH): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new InvalidRequest(`${what} must be a non-empty string.`);
  }
  if (value.length > longest) {
    throw new InvalidRequest(`${what} is longer than ${longest} characters.`);
  }
  return value;
}

/** Copies only the fields each block type allows, so nothing else reaches the model. */
function parseBlock(block: unknown, role: AgentMessage["role"]): Block {
  if (!isRecord(block)) throw new InvalidRequest("Each content block must be an object.");

  if (block.type === "text") {
    return { type: "text", text: shortText(block.text, "Text") };
  }
  if (block.type === "tool_use" && role === "assistant" && isRecord(block.input)) {
    shortText(JSON.stringify(block.input), "A tool input", MAX_TOOL_INPUT_LENGTH);
    return {
      type: "tool_use",
      id: shortText(block.id, "A tool call id"),
      name: shortText(block.name, "A tool name"),
      input: block.input,
    };
  }
  if (block.type === "tool_result" && role === "user") {
    return {
      type: "tool_result",
      tool_use_id: shortText(block.tool_use_id, "A tool call id"),
      content: shortText(block.content, "A tool result"),
    };
  }
  throw new InvalidRequest("Unsupported content block.");
}

function parseMessage(message: unknown): AgentMessage {
  if (!isRecord(message) || (message.role !== "user" && message.role !== "assistant")) {
    throw new InvalidRequest("Each message needs a role of user or assistant.");
  }
  const { role, content } = message;
  if (!Array.isArray(content) || content.length === 0 || content.length > MAX_BLOCKS_PER_MESSAGE) {
    throw new InvalidRequest(`Each message needs 1 to ${MAX_BLOCKS_PER_MESSAGE} content blocks.`);
  }
  return { role, content: content.map((block) => parseBlock(block, role)) };
}

/** Checks a request body against the size limits and returns the conversation in it. */
export function parseMessages(body: unknown): AgentMessage[] {
  if (!isRecord(body) || !Array.isArray(body.messages)) {
    throw new InvalidRequest("The request needs a list of messages.");
  }
  const { messages } = body;
  if (messages.length === 0 || messages.length > MAX_MESSAGES) {
    throw new InvalidRequest(`A conversation holds 1 to ${MAX_MESSAGES} messages.`);
  }
  const parsed = messages.map(parseMessage);
  if (parsed[0].role !== "user" || parsed[parsed.length - 1].role !== "user") {
    throw new InvalidRequest("A conversation starts and ends with a user message.");
  }
  if (JSON.stringify(parsed).length > MAX_REQUEST_LENGTH) {
    throw new InvalidRequest("The conversation is too long. Start again with a shorter one.");
  }
  return parsed;
}

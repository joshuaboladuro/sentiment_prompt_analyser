import { expect, test } from "vitest";
import { MAX_MESSAGES, MAX_TEXT_LENGTH, MAX_TOOL_INPUT_LENGTH } from "./limits";
import { InvalidRequest, parseMessages } from "./messages";

function user(text: string) {
  return { role: "user", content: [{ type: "text", text }] };
}

test("accepts a question from the visitor", () => {
  const body = { messages: [user("Why did this score negative?")] };

  expect(parseMessages(body)).toEqual(body.messages);
});

test("accepts a tool call and its result", () => {
  const messages = [
    user("Score this: lovely"),
    {
      role: "assistant",
      content: [{ type: "tool_use", id: "call_1", name: "classify", input: { text: "lovely" } }],
    },
    {
      role: "user",
      content: [{ type: "tool_result", tool_use_id: "call_1", content: '{"positive":0.9}' }],
    },
  ];

  expect(parseMessages({ messages })).toEqual(messages);
});

function comparing(before: string, after: string) {
  const call = { type: "tool_use", id: "call_1", name: "compare", input: { before, after } };
  const result = { type: "tool_result", tool_use_id: "call_1", content: "Before: ..." };
  return {
    messages: [
      user("Make this kinder"),
      { role: "assistant", content: [call] },
      { role: "user", content: [result] },
    ],
  };
}

test("accepts a comparison of two texts at the limit", () => {
  const body = comparing("a".repeat(MAX_TEXT_LENGTH), "b".repeat(MAX_TEXT_LENGTH));

  expect(parseMessages(body)).toEqual(body.messages);
});

test("drops fields a block is not meant to carry", () => {
  const sneaky = { type: "text", text: "hello", cache_control: { type: "ephemeral" } };

  const [message] = parseMessages({ messages: [{ role: "user", content: [sneaky] }] });

  expect(message.content).toEqual([{ type: "text", text: "hello" }]);
});

test.each([
  ["no messages", { messages: [] }],
  ["a body that is not a conversation", { prompt: "hello" }],
  ["too many messages", { messages: Array.from({ length: MAX_MESSAGES + 1 }, () => user("hi")) }],
  ["text over the limit", { messages: [user("a".repeat(MAX_TEXT_LENGTH + 1))] }],
  ["a tool input over the limit", comparing("a", "b".repeat(MAX_TOOL_INPUT_LENGTH))],
  ["an unknown role", { messages: [{ role: "system", content: [{ type: "text", text: "hi" }] }] }],
  ["an image block", { messages: [{ role: "user", content: [{ type: "image", source: {} }] }] }],
  [
    "a tool result from the assistant",
    {
      messages: [
        user("hi"),
        { role: "assistant", content: [{ type: "tool_result", tool_use_id: "a", content: "b" }] },
        user("hi"),
      ],
    },
  ],
  [
    "a conversation that ends with the assistant",
    { messages: [user("hi"), { role: "assistant", content: [{ type: "text", text: "hello" }] }] },
  ],
])("refuses %s", (_name, body) => {
  expect(() => parseMessages(body)).toThrow(InvalidRequest);
});

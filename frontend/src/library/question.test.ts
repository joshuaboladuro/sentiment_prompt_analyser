import { expect, test } from "vitest";
import { MODELS } from "@/agent/models";
import { parseQuestion } from "./question";

const QUESTION = {
  model: MODELS[0].id,
  question: "Why are parcels late?",
  passages: ["The courier lost it.", "Three weeks and no word."],
  memories: [],
};

test("numbers the passages and puts the question last", () => {
  const { model, prompt } = parseQuestion(QUESTION);

  expect(model).toBe(MODELS[0]);
  expect(prompt).toBe(
    "Passages:\n[1] The courier lost it.\n[2] Three weeks and no word.\n\nQuestion: Why are parcels late?",
  );
});

test("adds earlier notes when there are some", () => {
  const { prompt } = parseQuestion({ ...QUESTION, memories: ["It was the courier."] });

  expect(prompt).toContain("Earlier notes:\n- It was the courier.");
});

test.each([
  ["no body", null],
  ["an unknown model", { ...QUESTION, model: "someone/expensive-model" }],
  ["an empty question", { ...QUESTION, question: "  " }],
  ["a question that is too long", { ...QUESTION, question: "a".repeat(501) }],
  ["no passages", { ...QUESTION, passages: [] }],
  ["too many passages", { ...QUESTION, passages: Array(6).fill("a") }],
  ["a passage that is too long", { ...QUESTION, passages: ["a".repeat(601)] }],
  ["a passage that is not text", { ...QUESTION, passages: [{}] }],
  ["missing notes", { ...QUESTION, memories: undefined }],
])("refuses %s", (_name, body) => {
  expect(() => parseQuestion(body)).toThrow();
});

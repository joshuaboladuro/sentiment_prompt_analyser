// Asks a model the study questions, wherever MODEL_API_URL and MODEL_API_KEY point.
const BASE_URL = process.env.MODEL_API_URL?.replace(/\/+$/, "");
const TOKEN = process.env.MODEL_API_KEY ?? "none";
const LETTERS = ["A", "B", "C"];
const NO_ANSWER = "-";
const AT_ONCE = 6;
const ATTEMPTS = 6;

const INSTRUCTIONS =
  "You will read a short text and a question about it with three options. Reply with the letter of the best option and nothing else.";

function toPrompt({ text, question, options }) {
  const choices = options.map((option, index) => `${LETTERS[index]}. ${option}`).join("\n");
  return `Text: ${text}\n\nQuestion: ${question}\n${choices}`;
}

/** The letter a reply settles on. A reply without one is marked as wrong. */
function readLetter(reply) {
  const answer = reply.replace(/^[\s\S]*<\/think>/, "").trim();
  return answer.match(/(?:^|[^A-Za-z'])([ABC])(?![A-Za-z'])/)?.[1] ?? NO_ANSWER;
}

async function askOnce(model, item) {
  if (!BASE_URL) throw new Error("Set MODEL_API_URL first.");
  const started = performance.now();
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify({
      model,
      max_tokens: 1400,
      ...(process.env.REASONING_EFFORT && { reasoning: { effort: process.env.REASONING_EFFORT } }),
      messages: [
        { role: "system", content: INSTRUCTIONS },
        { role: "user", content: toPrompt(item) },
      ],
    }),
  });
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}: ${(await response.text()).slice(0, 160)}`);
    error.retry = response.status === 429 || response.status >= 500;
    throw error;
  }
  const { choices, usage } = await response.json();
  return {
    letter: readLetter(choices[0].message.content ?? ""),
    milliseconds: Math.round(performance.now() - started),
    inputTokens: usage.prompt_tokens,
    outputTokens: usage.completion_tokens,
  };
}

async function ask(model, item) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await askOnce(model, item);
    } catch (error) {
      if (!error.retry || attempt === ATTEMPTS) throw error;
      await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
    }
  }
}

/** Puts every question to one model and keeps its letters in the order of the questions. */
export async function runModel(model, questions) {
  const replies = new Array(questions.length);
  let next = 0;
  async function work() {
    while (next < questions.length) {
      const index = next++;
      replies[index] = await ask(model, questions[index]);
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  return {
    model,
    letters: replies.map((reply) => reply.letter).join(""),
    milliseconds: replies.map((reply) => reply.milliseconds),
    inputTokens: replies.map((reply) => reply.inputTokens),
    outputTokens: replies.map((reply) => reply.outputTokens),
  };
}

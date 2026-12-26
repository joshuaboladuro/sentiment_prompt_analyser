import type { Model } from "@/agent/models";
import { plainCitations } from "./citations";
import { measureSupport, type Support } from "./support";
import {
  MAX_MEMORY_LENGTH,
  MEMORIES_PER_QUESTION,
  PASSAGES_PER_QUESTION,
  type AnswerResponse,
  type Question,
} from "./question";
import type { MemoryHit, PassageHit, Store } from "./store";

/** A remembered question this close to the new one is worth passing on. */
export const RECALL_FROM = 0.5;

export type Lane =
  | { state: "running" }
  | {
      state: "answered";
      answer: string;
      milliseconds: number;
      dollars: number;
      tokens: number;
      support: Support;
      entryId: number;
    }
  | { state: "stopped"; reason: AnswerResponse };

export interface Evidence {
  passages: PassageHit[];
  memories: MemoryHit[];
}

type Embed = (texts: string[]) => Promise<number[][]>;

/** Finds what the models are given: the best matching passages, and earlier answers to a similar question. */
export async function gatherEvidence(
  question: string,
  store: Store,
  embed: Embed,
  useMemory: boolean,
): Promise<Evidence> {
  const [vector] = await embed([question]);
  return {
    passages: await store.searchPassages(question, vector, PASSAGES_PER_QUESTION),
    memories: useMemory ? await store.recall(vector, RECALL_FROM, MEMORIES_PER_QUESTION) : [],
  };
}

function toRequest(model: Model, question: string, { passages, memories }: Evidence): Question {
  return {
    model: model.id,
    question,
    passages: passages.map((passage) => passage.text),
    memories: memories.map((memory) =>
      `${memory.question} ${memory.answer}`.slice(0, MAX_MEMORY_LENGTH),
    ),
  };
}

async function send(question: Question): Promise<AnswerResponse> {
  try {
    const response = await fetch("/api/answer", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(question),
    });
    return await response.json();
  } catch {
    return { status: "resting", reason: "unavailable" };
  }
}

/** Asks one model, checks its answer against the passages and saves the result to the table. */
export async function runLane(
  model: Model,
  question: string,
  evidence: Evidence,
  store: Store,
  embed: Embed,
): Promise<{ lane: Lane; callsLeft: number | null }> {
  const response = await send(toRequest(model, question, evidence));
  if (response.status !== "ok") {
    return { lane: { state: "stopped", reason: response }, callsLeft: null };
  }

  const { milliseconds, dollars, tokens, visitorCallsLeft } = response;
  const answer = plainCitations(response.answer);
  const support = await measureSupport(
    answer,
    evidence.passages.map((passage) => passage.embedding),
    embed,
  );
  const entryId = await store.addRaceEntry({
    model: model.id,
    milliseconds,
    dollars,
    ...support,
  });
  return {
    lane: { state: "answered", answer, milliseconds, dollars, tokens, support, entryId },
    callsLeft: visitorCallsLeft,
  };
}

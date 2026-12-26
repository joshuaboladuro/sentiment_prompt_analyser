import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { env, pipeline } from "@huggingface/transformers";
import calibration from "../public/models/sentiment/calibration.json";
import type { Analysers } from "../src/agent/runTool";
import { scoreEmotions, type EmotionHead } from "../src/analysis/emotions";
import { groupByMeaning } from "../src/analysis/grouping";
import { normalise } from "../src/analysis/normalise";
import { calibrate, toScores, type LabelScore } from "../src/analysis/scores";
import type { Beside } from "../src/analysis/beside";
import { buildIndex } from "../src/analysis/search";
import { splitIntoPassages } from "../src/library/passages";
import { createSchema, createStore } from "../src/library/store";
import { openEmbedder } from "./embedder";
import { openLabeller } from "./labeller";

const EMOTION_HEAD_FILE = "public/models/emotions/head.json";

/** What the visitor has put in the app before they start chatting. */
export interface Loaded {
  messages: string[];
  beside?: Beside;
  documents: { name: string; text: string }[];
  kept: { question: string; answer: string }[];
}

async function openClassifier() {
  env.allowRemoteModels = false;
  env.localModelPath = "public/models/";
  const classify = await pipeline("text-classification", "sentiment", { dtype: "q8" });
  return async (text: string) => {
    const output = await classify(normalise(text), { top_k: null });
    return calibrate(toScores(output as LabelScore[]), calibration.temperature);
  };
}

/** Everything the chat's tools need, with the app's own models and database, outside a browser. */
export async function openAnalysers({
  messages,
  beside,
  documents,
  kept,
}: Loaded): Promise<Analysers> {
  const [classify, embed, shareLabels, headFile] = await Promise.all([
    openClassifier(),
    openEmbedder(),
    openLabeller(),
    readFile(EMOTION_HEAD_FILE, "utf8"),
  ]);
  const head = JSON.parse(headFile) as EmotionHead;
  const embedAll = (texts: string[]) => Promise.all(texts.map(embed));

  const database = await PGlite.create({ extensions: { vector } });
  await createSchema(database);
  const store = createStore(database);
  for (const { name, text } of documents) {
    const passages = splitIntoPassages(text);
    await store.addPassages(name, passages, await embedAll(passages));
  }
  for (const { question, answer } of kept) {
    await store.remember(question, answer, await embed(question));
  }

  return {
    classify: (texts) => Promise.all(texts.map(classify)),
    readEmotions: async (texts) =>
      (await embedAll(texts)).map((embedding) => scoreEmotions(embedding, head)),
    shareLabels,
    embed: embedAll,
    groupByMeaning: async (embeddings) => groupByMeaning(embeddings),
    searchIndex: { ...(await buildIndex(messages, embedAll)), beside },
    openLibrary: async () => store,
  };
}

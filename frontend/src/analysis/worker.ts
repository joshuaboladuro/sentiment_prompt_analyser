import {
  env,
  pipeline,
  type FeatureExtractionPipeline,
  type ProgressInfo,
} from "@huggingface/transformers";
import calibration from "../../public/models/sentiment/calibration.json";
import { DOWNLOAD_BYTES, trackDownload } from "./downloadProgress";
import { spaceEmoji } from "./emoji";
import { scoreEmotions, type EmotionHead } from "./emotions";
import { groupByMeaning } from "./grouping";
import { inAskedOrder, type LabelGroup, type RankedLabels } from "./labels";
import { normalise } from "./normalise";
import { eachAlone } from "./oneAtATime";
import type { ModelName, Task, TaskOutput, WorkerMessage, WorkerRequest } from "./protocol";
import { loadOnce, withRetries } from "./retry";
import { calibrate, toScores, type LabelScore } from "./scores";

// The models and the ONNX runtime are served by this app, so nothing is fetched from a third party.
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = "/models/";
if (env.backends.onnx.wasm) {
  // The library's default runtime also covers WebGPU, which the app does not use. It is twice
  // the size and never finishes starting in WebKit, the engine behind Safari.
  env.backends.onnx.wasm.wasmPaths = {
    mjs: "/ort/ort-wasm-simd-threaded.mjs",
    wasm: "/ort/ort-wasm-simd-threaded.wasm",
  };
}

// Transformers.js keeps each model in Cache Storage itself. A private window's HTTP cache
// lives in memory and is too small for a second copy, which made the download fail there.
env.fetch = (input, init) => fetch(input, { ...init, cache: "no-store" });

const LOAD_FAILED = "The model could not load. Check your connection and try again.";
const EMOTION_HEAD_URL = "/models/emotions/head.json";

interface EmbeddingModel {
  extract: FeatureExtractionPipeline;
  emotionHead: EmotionHead;
}

function post(message: WorkerMessage): void {
  self.postMessage(message);
}

function progressReporter(model: ModelName) {
  const track = trackDownload(DOWNLOAD_BYTES[model]);

  return (info: ProgressInfo): void => {
    if (info.status !== "progress") return;
    post({ type: "progress", model, ...track(info.file, info.loaded) });
  };
}

type OnProgress = (info: ProgressInfo) => void;

/** Loads a model, with retries, and tells the page how it is going and how it ended. */
async function load<T>(model: ModelName, start: (onProgress: OnProgress) => Promise<T>) {
  const report = progressReporter(model);
  let ended = false;
  // When one file fails the others carry on downloading, and their progress would hide the error.
  const onProgress: OnProgress = (info) => {
    if (!ended) report(info);
  };

  try {
    const loaded = await withRetries(() => start(onProgress));
    ended = true;
    post({ type: "ready", model });
    return loaded;
  } catch (error) {
    ended = true;
    console.error(`The ${model} model could not load:`, error);
    post({ type: "load-error", model, message: LOAD_FAILED });
    throw new Error(LOAD_FAILED);
  }
}

/** Transformers.js carries on without a tokenizer when its file is missing, then fails on every text. */
function withTokenizer<T extends { tokenizer?: unknown }>(model: T): T {
  if (!model.tokenizer) throw new Error("The tokenizer did not download.");
  return model;
}

async function loadEmotionHead(): Promise<EmotionHead> {
  const response = await fetch(EMOTION_HEAD_URL);
  if (!response.ok) throw new Error(`Could not load the emotion head: HTTP ${response.status}`);
  return response.json();
}

async function startEmbeddingModel(onProgress: OnProgress): Promise<EmbeddingModel> {
  const [extract, emotionHead] = await Promise.all([
    pipeline("feature-extraction", "embeddings", {
      dtype: "q8",
      progress_callback: onProgress,
    }),
    loadEmotionHead(),
  ]);
  return { extract: withTokenizer(extract), emotionHead };
}

const classifier = load("sentiment", async (onProgress) =>
  withTokenizer(
    await pipeline("text-classification", "sentiment", {
      dtype: "q8",
      progress_callback: onProgress,
    }),
  ),
);

// Waits for the sentiment model so a second download never slows down the first score.
const embeddingModel = loadOnce(() =>
  classifier.catch(() => undefined).then(() => load("embeddings", startEmbeddingModel)),
);
embeddingModel().catch(() => undefined);

/** The label model is the largest download, so it is only fetched when first asked for. */
const labeller = loadOnce(() =>
  load("labels", async (onProgress) =>
    withTokenizer(
      await pipeline("zero-shot-classification", "labels", {
        // The file holds 16 bit weights that are cast to 32 bit as it loads.
        dtype: "fp32",
        progress_callback: onProgress,
      }),
    ),
  ),
);

type StillWanted = () => boolean;

async function embed(texts: string[], stillWanted: StillWanted): Promise<number[][]> {
  const { extract } = await embeddingModel();
  return eachAlone(
    texts,
    async (text) => {
      const embedding = await extract(spaceEmoji(text), { pooling: "mean", normalize: true });
      return (embedding.tolist() as number[][])[0];
    },
    stillWanted,
  );
}

async function shareLabels(texts: string[], groups: LabelGroup[]): Promise<number[][][]> {
  const label = await labeller();
  const shares: number[][][] = [];
  for (const text of texts) {
    const perGroup: number[][] = [];
    for (const { labels, template } of groups) {
      const ranked = await label(spaceEmoji(text), labels, { hypothesis_template: template });
      perGroup.push(inAskedOrder(labels, ranked as RankedLabels));
    }
    shares.push(perGroup);
  }
  return shares;
}

interface TaskInput {
  texts: string[];
  groups: LabelGroup[];
  vectors: number[][];
  stillWanted: StillWanted;
}

type TaskRunner<T extends Task> = (input: TaskInput) => Promise<TaskOutput[T]>;

const TASKS: { [T in Task]: TaskRunner<T> } = {
  async classify({ texts, stillWanted }) {
    const classify = await classifier;
    return eachAlone(
      texts,
      async (text) => {
        const output = await classify(normalise(text), { top_k: null });
        return calibrate(toScores(output as LabelScore[]), calibration.temperature);
      },
      stillWanted,
    );
  },
  async emotions({ texts, stillWanted }) {
    const [{ emotionHead }, embeddings] = await Promise.all([
      embeddingModel(),
      embed(texts, stillWanted),
    ]);
    return embeddings.map((embedding) => scoreEmotions(embedding, emotionHead));
  },
  embed: ({ texts, stillWanted }) => embed(texts, stillWanted),
  labels: ({ texts, groups }) => shareLabels(texts, groups),
  themes: async ({ vectors }) => groupByMeaning(vectors),
};

/** The requests being worked on. A cancelled one is taken out, which stops it at its next text. */
const wanted = new Set<number>();

self.addEventListener("message", async (event: MessageEvent<WorkerRequest>) => {
  if ("cancel" in event.data) {
    wanted.delete(event.data.cancel);
    return;
  }

  const { id, task, texts, groups = [], vectors = [] } = event.data;
  const stillWanted = () => wanted.has(id);
  wanted.add(id);
  try {
    const output = await TASKS[task]({ texts, groups, vectors, stillWanted });
    post({ type: "result", id, output });
  } catch (error) {
    // Nobody is waiting for the answer to a cancelled request, an error included.
    if (!stillWanted()) return;
    post({ type: "error", id, message: error instanceof Error ? error.message : String(error) });
  } finally {
    wanted.delete(id);
  }
});

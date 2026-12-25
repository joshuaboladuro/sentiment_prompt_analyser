import {
  env,
  pipeline,
  type FeatureExtractionPipeline,
  type ProgressInfo,
} from "@huggingface/transformers";
import { scoreEmotions, type EmotionHead } from "./emotions";
import { normalise } from "./normalise";
import type { AnalysisRequest, ModelName, Task, TaskOutput, WorkerMessage } from "./protocol";
import { toScores, type LabelScore } from "./scores";

// The models and the ONNX runtime are served by this app, so nothing is fetched from a third party.
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = "/models/";
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths = "/ort/";
}

const EMOTION_HEAD_URL = "/models/emotions/head.json";

interface EmbeddingModel {
  extract: FeatureExtractionPipeline;
  emotionHead: EmotionHead;
}

function post(message: WorkerMessage): void {
  self.postMessage(message);
}

/** Adds up the bytes of every file a model downloads and reports the running total. */
function progressReporter(model: ModelName) {
  const files = new Map<string, { loaded: number; total: number }>();

  return (info: ProgressInfo): void => {
    if (info.status !== "progress") return;
    files.set(info.file, { loaded: info.loaded, total: info.total });

    let loadedBytes = 0;
    let totalBytes = 0;
    for (const file of files.values()) {
      loadedBytes += file.loaded;
      totalBytes += file.total;
    }
    post({ type: "progress", model, loadedBytes, totalBytes });
  };
}

function announce<T>(model: ModelName, loading: Promise<T>): Promise<T> {
  loading.then(
    () => post({ type: "ready", model }),
    (error: unknown) => post({ type: "load-error", model, message: String(error) }),
  );
  return loading;
}

async function loadEmotionHead(): Promise<EmotionHead> {
  const response = await fetch(EMOTION_HEAD_URL);
  if (!response.ok) throw new Error(`Could not load the emotion head: HTTP ${response.status}`);
  return response.json();
}

async function loadEmbeddingModel(): Promise<EmbeddingModel> {
  const [extract, emotionHead] = await Promise.all([
    pipeline("feature-extraction", "embeddings", {
      dtype: "q8",
      progress_callback: progressReporter("embeddings"),
    }),
    loadEmotionHead(),
  ]);
  return { extract, emotionHead };
}

const classifier = announce(
  "sentiment",
  pipeline("text-classification", "sentiment", {
    dtype: "q8",
    progress_callback: progressReporter("sentiment"),
  }),
);

// Waits for the sentiment model so a second download never slows down the first score.
const embeddingModel = classifier
  .catch(() => undefined)
  .then(() => announce("embeddings", loadEmbeddingModel()));

async function embed(texts: string[]): Promise<number[][]> {
  const { extract } = await embeddingModel;
  const embeddings = await extract(texts, { pooling: "mean", normalize: true });
  return embeddings.tolist() as number[][];
}

const TASKS: { [T in Task]: (texts: string[]) => Promise<TaskOutput[T]> } = {
  async classify(texts) {
    const classify = await classifier;
    const output = await classify(texts.map(normalise), { top_k: null });
    return (output as LabelScore[][]).map(toScores);
  },
  async emotions(texts) {
    const [{ emotionHead }, embeddings] = await Promise.all([embeddingModel, embed(texts)]);
    return embeddings.map((embedding) => scoreEmotions(embedding, emotionHead));
  },
  embed,
};

self.addEventListener("message", async (event: MessageEvent<AnalysisRequest>) => {
  const { id, task, texts } = event.data;
  try {
    post({ type: "result", id, output: await TASKS[task](texts) });
  } catch (error) {
    post({ type: "error", id, message: String(error) });
  }
});

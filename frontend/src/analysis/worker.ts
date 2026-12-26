import {
  env,
  pipeline,
  type FeatureExtractionPipeline,
  type ProgressInfo,
  type ZeroShotClassificationPipeline,
} from "@huggingface/transformers";
import { scoreEmotions, type EmotionHead } from "./emotions";
import { groupByMeaning } from "./grouping";
import { inAskedOrder, type LabelGroup, type RankedLabels } from "./labels";
import { normalise } from "./normalise";
import { eachAlone } from "./oneAtATime";
import type { ModelName, Task, TaskOutput, WorkerMessage, WorkerRequest } from "./protocol";
import { toScores, type LabelScore } from "./scores";

// The models and the ONNX runtime are served by this app, so nothing is fetched from a third party.
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = "/models/";
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths = "/ort/";
}

// Transformers.js keeps each model in Cache Storage itself. A private window's HTTP cache
// lives in memory and is too small for a second copy, which made the download fail there.
env.fetch = (input, init) => fetch(input, { ...init, cache: "no-store" });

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

let labeller: Promise<ZeroShotClassificationPipeline> | undefined;

/** The label model is the largest download, so it is only fetched when first asked for. */
function loadLabeller(): Promise<ZeroShotClassificationPipeline> {
  if (!labeller) {
    labeller = announce(
      "labels",
      pipeline("zero-shot-classification", "labels", {
        // The file holds 16 bit weights that are cast to 32 bit as it loads.
        dtype: "fp32",
        progress_callback: progressReporter("labels"),
      }),
    );
    // A failed download is forgotten, so the next request tries again.
    labeller.catch(() => {
      labeller = undefined;
    });
  }
  return labeller;
}

type StillWanted = () => boolean;

async function embed(texts: string[], stillWanted: StillWanted): Promise<number[][]> {
  const { extract } = await embeddingModel;
  return eachAlone(
    texts,
    async (text) => {
      const embedding = await extract(text, { pooling: "mean", normalize: true });
      return (embedding.tolist() as number[][])[0];
    },
    stillWanted,
  );
}

async function shareLabels(texts: string[], groups: LabelGroup[]): Promise<number[][][]> {
  const label = await loadLabeller();
  const shares: number[][][] = [];
  for (const text of texts) {
    const perGroup: number[][] = [];
    for (const { labels, template } of groups) {
      const ranked = await label(text, labels, { hypothesis_template: template });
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
        return toScores(output as LabelScore[]);
      },
      stillWanted,
    );
  },
  async emotions({ texts, stillWanted }) {
    const [{ emotionHead }, embeddings] = await Promise.all([
      embeddingModel,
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
    if (stillWanted()) post({ type: "error", id, message: String(error) });
  } finally {
    wanted.delete(id);
  }
});

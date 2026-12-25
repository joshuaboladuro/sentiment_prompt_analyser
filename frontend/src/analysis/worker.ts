import { env, pipeline, type ProgressInfo } from "@huggingface/transformers";
import { normalise } from "./normalise";
import type { ClassifyRequest, WorkerMessage } from "./protocol";
import { toScores, type LabelScore } from "./scores";

// The model and the ONNX runtime are served by this app, so nothing is fetched from a third party.
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = "/models/";
if (env.backends.onnx.wasm) {
  env.backends.onnx.wasm.wasmPaths = "/ort/";
}

const fileProgress = new Map<string, { loaded: number; total: number }>();

function post(message: WorkerMessage): void {
  self.postMessage(message);
}

function reportProgress(info: ProgressInfo): void {
  if (info.status !== "progress") return;
  fileProgress.set(info.file, { loaded: info.loaded, total: info.total });

  let loadedBytes = 0;
  let totalBytes = 0;
  for (const file of fileProgress.values()) {
    loadedBytes += file.loaded;
    totalBytes += file.total;
  }
  post({ type: "progress", loadedBytes, totalBytes });
}

const classifier = pipeline("text-classification", "sentiment", {
  dtype: "q8",
  progress_callback: reportProgress,
});

classifier.then(
  () => post({ type: "ready" }),
  (error: unknown) => post({ type: "error", message: String(error) }),
);

self.addEventListener("message", async (event: MessageEvent<ClassifyRequest>) => {
  const { id, texts } = event.data;
  try {
    const classify = await classifier;
    const output = await classify(texts.map(normalise), { top_k: null });
    post({ type: "result", id, scores: (output as LabelScore[][]).map(toScores) });
  } catch (error) {
    post({ type: "error", id, message: String(error) });
  }
});

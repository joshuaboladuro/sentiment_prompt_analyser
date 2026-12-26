import type { Emotion } from "./emotions";
import type { Grouping } from "./grouping";
import type { LabelGroup } from "./labels";
import type {
  AnalysisRequest,
  ModelName,
  Task,
  TaskOutput,
  WorkerMessage,
  WorkerRequest,
} from "./protocol";
import type { Scores } from "./types";

export type ModelStatus =
  | { phase: "loading"; loadedBytes: number; totalBytes: number }
  | { phase: "ready" }
  | { phase: "error"; message: string };

export interface AnalysisClient {
  /** Aborting the signal rejects the request and tells the worker to stop working on it. */
  classify(texts: string[], signal?: AbortSignal): Promise<Scores[]>;
  readEmotions(texts: string[], signal?: AbortSignal): Promise<Emotion[][]>;
  embed(texts: string[]): Promise<number[][]>;
  shareLabels(texts: string[], groups: LabelGroup[]): Promise<number[][][]>;
  /** Clusters and maps embeddings in the worker, so a large batch cannot freeze the page. */
  groupByMeaning(vectors: number[][]): Promise<Grouping>;
  dispose(): void;
}

interface WorkerLike extends Pick<Worker, "addEventListener" | "terminate"> {
  postMessage(request: WorkerRequest): void;
}

interface Options extends Pick<AnalysisRequest, "groups" | "vectors"> {
  signal?: AbortSignal;
}

const MODELS: ModelName[] = ["sentiment", "embeddings", "labels"];
const NOT_STARTED = "The scoring could not start.";
const CANCELLED = "The request was cancelled.";

interface Pending {
  /** The model the request waits on, or null when it needs none. */
  model: ModelName | null;
  resolve: (output: TaskOutput[Task]) => void;
  reject: (error: Error) => void;
}

const MODEL_FOR_TASK: Record<Task, ModelName | null> = {
  classify: "sentiment",
  emotions: "embeddings",
  embed: "embeddings",
  labels: "labels",
  themes: null,
};

/** Wraps the analysis worker so callers get a promise per request instead of raw messages. */
export function createAnalysisClient(
  worker: WorkerLike,
  onStatus: (model: ModelName, status: ModelStatus) => void,
): AnalysisClient {
  const pending = new Map<number, Pending>();
  let nextId = 0;

  function settle(id: number): Pending | undefined {
    const request = pending.get(id);
    pending.delete(id);
    return request;
  }

  function failAll(error: Error, model?: ModelName): void {
    for (const [id, request] of pending) {
      if (model && request.model !== model) continue;
      request.reject(error);
      pending.delete(id);
    }
  }

  function run<T extends Task>(
    task: T,
    texts: string[],
    { signal, ...extra }: Options = {},
  ): Promise<TaskOutput[T]> {
    if (signal?.aborted) return Promise.reject(new Error(CANCELLED));

    const request: AnalysisRequest = { id: nextId++, task, texts, ...extra };
    return new Promise((resolve, reject) => {
      pending.set(request.id, {
        model: MODEL_FOR_TASK[task],
        // The worker answers each request with the output of the task it was sent.
        resolve: resolve as Pending["resolve"],
        reject,
      });
      worker.postMessage(request);
      signal?.addEventListener(
        "abort",
        () => {
          if (!settle(request.id)) return;
          worker.postMessage({ cancel: request.id });
          reject(new Error(CANCELLED));
        },
        { once: true },
      );
    });
  }

  worker.addEventListener("message", (event: MessageEvent<WorkerMessage>) => {
    const message = event.data;
    switch (message.type) {
      case "progress":
        onStatus(message.model, {
          phase: "loading",
          loadedBytes: message.loadedBytes,
          totalBytes: message.totalBytes,
        });
        break;
      case "ready":
        onStatus(message.model, { phase: "ready" });
        break;
      case "result":
        settle(message.id)?.resolve(message.output);
        break;
      case "error":
        settle(message.id)?.reject(new Error(message.message));
        break;
      case "load-error":
        onStatus(message.model, { phase: "error", message: message.message });
        failAll(new Error(message.message), message.model);
        break;
    }
  });

  // Sent when the worker's own script fails to download, so no model will ever report back.
  worker.addEventListener("error", () => {
    for (const model of MODELS) onStatus(model, { phase: "error", message: NOT_STARTED });
    failAll(new Error(NOT_STARTED));
  });

  return {
    classify: (texts, signal) => run("classify", texts, { signal }),
    readEmotions: (texts, signal) => run("emotions", texts, { signal }),
    embed: (texts) => run("embed", texts),
    shareLabels: (texts, groups) => run("labels", texts, { groups }),
    groupByMeaning: (vectors) => run("themes", [], { vectors }),
    dispose() {
      failAll(new Error("The analysis worker was stopped."));
      worker.terminate();
    },
  };
}

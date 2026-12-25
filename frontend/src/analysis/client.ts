import type { Emotion } from "./emotions";
import type { Grouping } from "./grouping";
import type { LabelGroup } from "./labels";
import type { AnalysisRequest, ModelName, Task, TaskOutput, WorkerMessage } from "./protocol";
import type { Scores } from "./types";

export type ModelStatus =
  | { phase: "loading"; loadedBytes: number; totalBytes: number }
  | { phase: "ready" }
  | { phase: "error"; message: string };

export interface AnalysisClient {
  classify(texts: string[]): Promise<Scores[]>;
  readEmotions(texts: string[]): Promise<Emotion[][]>;
  embed(texts: string[]): Promise<number[][]>;
  shareLabels(texts: string[], groups: LabelGroup[]): Promise<number[][][]>;
  /** Clusters and maps embeddings in the worker, so a large batch cannot freeze the page. */
  groupByMeaning(vectors: number[][]): Promise<Grouping>;
  dispose(): void;
}

type WorkerLike = Pick<Worker, "postMessage" | "addEventListener" | "terminate">;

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
    extra: Pick<AnalysisRequest, "groups" | "vectors"> = {},
  ): Promise<TaskOutput[T]> {
    const request: AnalysisRequest = { id: nextId++, task, texts, ...extra };
    return new Promise((resolve, reject) => {
      pending.set(request.id, {
        model: MODEL_FOR_TASK[task],
        // The worker answers each request with the output of the task it was sent.
        resolve: resolve as Pending["resolve"],
        reject,
      });
      worker.postMessage(request);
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

  return {
    classify: (texts) => run("classify", texts),
    readEmotions: (texts) => run("emotions", texts),
    embed: (texts) => run("embed", texts),
    shareLabels: (texts, groups) => run("labels", texts, { groups }),
    groupByMeaning: (vectors) => run("themes", [], { vectors }),
    dispose() {
      failAll(new Error("The analysis worker was stopped."));
      worker.terminate();
    },
  };
}

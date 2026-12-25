import type { ClassifyRequest, WorkerMessage } from "./protocol";
import type { Scores } from "./types";

export type ModelStatus =
  | { phase: "loading"; loadedBytes: number; totalBytes: number }
  | { phase: "ready" }
  | { phase: "error"; message: string };

export interface AnalysisClient {
  classify(texts: string[]): Promise<Scores[]>;
  dispose(): void;
}

type WorkerLike = Pick<Worker, "postMessage" | "addEventListener" | "terminate">;

interface Pending {
  resolve: (scores: Scores[]) => void;
  reject: (error: Error) => void;
}

/** Wraps the analysis worker so callers get a promise per request instead of raw messages. */
export function createAnalysisClient(
  worker: WorkerLike,
  onStatus: (status: ModelStatus) => void,
): AnalysisClient {
  const pending = new Map<number, Pending>();
  let nextId = 0;

  function failAll(error: Error): void {
    for (const request of pending.values()) request.reject(error);
    pending.clear();
  }

  worker.addEventListener("message", (event: MessageEvent<WorkerMessage>) => {
    const message = event.data;
    switch (message.type) {
      case "progress":
        onStatus({ phase: "loading", loadedBytes: message.loadedBytes, totalBytes: message.totalBytes });
        break;
      case "ready":
        onStatus({ phase: "ready" });
        break;
      case "result":
        pending.get(message.id)?.resolve(message.scores);
        pending.delete(message.id);
        break;
      case "error":
        if (message.id === undefined) {
          onStatus({ phase: "error", message: message.message });
          failAll(new Error(message.message));
        } else {
          pending.get(message.id)?.reject(new Error(message.message));
          pending.delete(message.id);
        }
        break;
    }
  });

  return {
    classify(texts) {
      const request: ClassifyRequest = { id: nextId++, texts };
      return new Promise((resolve, reject) => {
        pending.set(request.id, { resolve, reject });
        worker.postMessage(request);
      });
    },
    dispose() {
      failAll(new Error("The analysis worker was stopped."));
      worker.terminate();
    },
  };
}

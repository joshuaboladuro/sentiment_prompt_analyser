"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createAnalysisClient, type AnalysisClient, type ModelStatus } from "./client";
import type { Emotion } from "./emotions";
import type { ModelName } from "./protocol";
import type { Scores } from "./types";

const STARTING: ModelStatus = { phase: "loading", loadedBytes: 0, totalBytes: 0 };

function notStarted(): Promise<never> {
  return Promise.reject(new Error("The model has not started yet."));
}

/** Starts the analysis worker when the page opens, so the models download while the visitor types. */
export function useAnalysis() {
  const [statuses, setStatuses] = useState<Record<ModelName, ModelStatus>>({
    sentiment: STARTING,
    embeddings: STARTING,
  });
  const client = useRef<AnalysisClient | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    const created = createAnalysisClient(worker, (model, status) =>
      setStatuses((current) => ({ ...current, [model]: status })),
    );
    client.current = created;
    return () => {
      created.dispose();
      client.current = null;
    };
  }, []);

  const classify = useCallback(
    (texts: string[]): Promise<Scores[]> => client.current?.classify(texts) ?? notStarted(),
    [],
  );
  const readEmotions = useCallback(
    (texts: string[]): Promise<Emotion[][]> => client.current?.readEmotions(texts) ?? notStarted(),
    [],
  );

  const embed = useCallback(
    (texts: string[]): Promise<number[][]> => client.current?.embed(texts) ?? notStarted(),
    [],
  );

  return {
    status: statuses.sentiment,
    embeddingStatus: statuses.embeddings,
    classify,
    readEmotions,
    embed,
  };
}

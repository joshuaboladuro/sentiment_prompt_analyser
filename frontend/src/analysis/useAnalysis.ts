"use client";

import { useCallback, useEffect, useState } from "react";
import { createAnalysisClient, type AnalysisClient, type ModelStatus } from "./client";
import type { Emotion } from "./emotions";
import type { Grouping } from "./grouping";
import type { LabelGroup } from "./labels";
import type { ModelName } from "./protocol";
import type { Scores } from "./types";

const STARTING: ModelStatus = { phase: "loading", loadedBytes: 0, totalBytes: 0 };
const ALL_STARTING: Record<ModelName, ModelStatus> = {
  sentiment: STARTING,
  embeddings: STARTING,
  labels: STARTING,
};

function notStarted(): Promise<never> {
  return Promise.reject(new Error("The model has not started yet."));
}

/** Starts the analysis worker when the page opens, so the models download while the visitor types. */
export function useAnalysis() {
  const [statuses, setStatuses] = useState(ALL_STARTING);
  const [attempt, setAttempt] = useState(0);
  // Kept in state so that a new worker gives the callbacks below a new identity,
  // which makes every panel ask again for whatever it is showing.
  const [client, setClient] = useState<AnalysisClient | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    const created = createAnalysisClient(worker, (model, status) =>
      setStatuses((current) => ({ ...current, [model]: status })),
    );
    setStatuses(ALL_STARTING);
    setClient(created);
    return () => created.dispose();
  }, [attempt]);

  const restart = useCallback(() => setAttempt((current) => current + 1), []);

  const classify = useCallback(
    (texts: string[], signal?: AbortSignal): Promise<Scores[]> =>
      client?.classify(texts, signal) ?? notStarted(),
    [client],
  );
  const readEmotions = useCallback(
    (texts: string[], signal?: AbortSignal): Promise<Emotion[][]> =>
      client?.readEmotions(texts, signal) ?? notStarted(),
    [client],
  );

  const embed = useCallback(
    (texts: string[]): Promise<number[][]> => client?.embed(texts) ?? notStarted(),
    [client],
  );
  const shareLabels = useCallback(
    (texts: string[], groups: LabelGroup[]): Promise<number[][][]> =>
      client?.shareLabels(texts, groups) ?? notStarted(),
    [client],
  );

  const groupByMeaning = useCallback(
    (vectors: number[][]): Promise<Grouping> => client?.groupByMeaning(vectors) ?? notStarted(),
    [client],
  );

  return {
    status: statuses.sentiment,
    embeddingStatus: statuses.embeddings,
    labelStatus: statuses.labels,
    restart,
    classify,
    readEmotions,
    embed,
    shareLabels,
    groupByMeaning,
  };
}

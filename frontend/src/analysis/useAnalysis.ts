"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createAnalysisClient, type AnalysisClient, type ModelStatus } from "./client";
import type { Emotion } from "./emotions";
import type { Grouping } from "./grouping";
import type { LabelGroup } from "./labels";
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
    labels: STARTING,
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
    (texts: string[], signal?: AbortSignal): Promise<Scores[]> =>
      client.current?.classify(texts, signal) ?? notStarted(),
    [],
  );
  const readEmotions = useCallback(
    (texts: string[], signal?: AbortSignal): Promise<Emotion[][]> =>
      client.current?.readEmotions(texts, signal) ?? notStarted(),
    [],
  );

  const embed = useCallback(
    (texts: string[]): Promise<number[][]> => client.current?.embed(texts) ?? notStarted(),
    [],
  );
  const shareLabels = useCallback(
    (texts: string[], groups: LabelGroup[]): Promise<number[][][]> =>
      client.current?.shareLabels(texts, groups) ?? notStarted(),
    [],
  );

  const groupByMeaning = useCallback(
    (vectors: number[][]): Promise<Grouping> =>
      client.current?.groupByMeaning(vectors) ?? notStarted(),
    [],
  );

  return {
    status: statuses.sentiment,
    embeddingStatus: statuses.embeddings,
    labelStatus: statuses.labels,
    classify,
    readEmotions,
    embed,
    shareLabels,
    groupByMeaning,
  };
}

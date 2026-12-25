"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createAnalysisClient, type AnalysisClient, type ModelStatus } from "./client";
import type { Scores } from "./types";

const STARTING: ModelStatus = { phase: "loading", loadedBytes: 0, totalBytes: 0 };

/** Starts the analysis worker when the page opens, so the model downloads while the visitor types. */
export function useAnalysis() {
  const [status, setStatus] = useState<ModelStatus>(STARTING);
  const client = useRef<AnalysisClient | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    const created = createAnalysisClient(worker, setStatus);
    client.current = created;
    return () => {
      created.dispose();
      client.current = null;
    };
  }, []);

  const classify = useCallback((texts: string[]): Promise<Scores[]> => {
    if (!client.current) return Promise.reject(new Error("The model has not started yet."));
    return client.current.classify(texts);
  }, []);

  return { status, classify };
}

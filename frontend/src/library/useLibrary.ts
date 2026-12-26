"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { openStore } from "./openStore";
import { splitIntoPassages } from "./passages";
import type { Memory, Source, Standing, Store } from "./store";

export const MAX_PASSAGES = 2000;
const CHUNK_SIZE = 25;

type Phase = "closed" | "opening" | "ready" | "failed";

interface Contents {
  sources: Source[];
  memories: Memory[];
  standings: Standing[];
}

const EMPTY: Contents = { sources: [], memories: [], standings: [] };

/** Opens the vector database when it is first needed and keeps the page in step with it. */
export function useLibrary(open: boolean, embed: (texts: string[]) => Promise<number[][]>) {
  const [phase, setPhase] = useState<Phase>("closed");
  const [saved, setSaved] = useState(true);
  const [contents, setContents] = useState<Contents>(EMPTY);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const store = useRef<Store | null>(null);

  const refresh = useCallback(async () => {
    const current = store.current;
    if (!current) return;
    setContents({
      sources: await current.sources(),
      memories: await current.memories(),
      standings: await current.standings(),
    });
  }, []);

  const start = useCallback(async () => {
    setPhase("opening");
    try {
      const opened = await openStore();
      store.current = opened.store;
      setSaved(opened.saved);
      await refresh();
      setPhase("ready");
    } catch (error) {
      console.error("The vector database did not open:", error);
      setPhase("failed");
    }
  }, [refresh]);

  useEffect(() => {
    if (open && phase === "closed") start();
  }, [open, phase, start]);

  const total = contents.sources.reduce((sum, source) => sum + source.passages, 0);

  /** Splits, embeds and stores a text. Rejects with a message fit to show. */
  const add = useCallback(
    async (name: string, text: string) => {
      const current = store.current;
      const passages = splitIntoPassages(text);
      if (!current || passages.length === 0) return;
      if (total + passages.length > MAX_PASSAGES) {
        throw new Error(
          `That would make ${total + passages.length} passages. The library holds ${MAX_PASSAGES}.`,
        );
      }
      setProgress({ done: 0, total: passages.length });
      try {
        const embeddings: number[][] = [];
        for (let from = 0; from < passages.length; from += CHUNK_SIZE) {
          embeddings.push(...(await embed(passages.slice(from, from + CHUNK_SIZE))));
          setProgress({ done: embeddings.length, total: passages.length });
        }
        // Adding a text under a name already in the library replaces the older copy.
        await current.removeSource(name);
        await current.addPassages(name, passages, embeddings);
        await refresh();
      } finally {
        setProgress(null);
      }
    },
    [embed, refresh, total],
  );

  const change = useCallback(
    async (work: (current: Store) => Promise<unknown>) => {
      if (!store.current) return;
      await work(store.current);
      await refresh();
    },
    [refresh],
  );

  return { phase, saved, ...contents, total, progress, store, add, change, refresh, retry: start };
}

export type Library = ReturnType<typeof useLibrary>;

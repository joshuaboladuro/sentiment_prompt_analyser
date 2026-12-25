"use client";

import { useEffect, useState } from "react";
import { search, type SearchHit, type SearchIndex } from "./search";

export const DEBOUNCE_MS = 250;

type Embed = (texts: string[]) => Promise<number[][]>;

/** Searches the index shortly after the visitor stops typing. Null when there is nothing to show. */
export function useSearch(query: string, index: SearchIndex | null, embed: Embed, count: number) {
  const [hits, setHits] = useState<SearchHit[] | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || !index) {
      setHits(null);
      return;
    }

    let outOfDate = false;
    const timer = setTimeout(() => {
      embed([trimmed]).then(
        ([vector]) => {
          if (!outOfDate) setHits(search(index, vector, count));
        },
        // The index was built with the same model, so a failure here means the worker has stopped.
        () => {},
      );
    }, DEBOUNCE_MS);

    return () => {
      outOfDate = true;
      clearTimeout(timer);
    };
  }, [query, index, embed, count]);

  return hits;
}

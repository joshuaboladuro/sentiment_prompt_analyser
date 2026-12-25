"use client";

import { useEffect, useState } from "react";
import { similarity } from "./search";

export const DEBOUNCE_MS = 250;

type Embed = (texts: string[]) => Promise<number[][]>;

/** Cosine similarity between two texts, shortly after typing stops. Null until both have words. */
export function useSimilarity(first: string, second: string, embed: Embed): number | null {
  const [value, setValue] = useState<number | null>(null);

  useEffect(() => {
    const texts = [first.trim(), second.trim()];
    if (texts.includes("")) {
      setValue(null);
      return;
    }

    let outOfDate = false;
    const timer = setTimeout(() => {
      embed(texts).then(
        ([a, b]) => {
          if (!outOfDate) setValue(similarity(a, b));
        },
        // The figure is an extra, so the scores stay on screen without it.
        () => {
          if (!outOfDate) setValue(null);
        },
      );
    }, DEBOUNCE_MS);

    return () => {
      outOfDate = true;
      clearTimeout(timer);
    };
  }, [first, second, embed]);

  return value;
}

"use client";

import { useEffect, useState } from "react";
import type { Scores, SentimentResult } from "./types";
import { measureWordImpact, type WordImpact } from "./wordImpact";

type Classify = (texts: string[], signal?: AbortSignal) => Promise<Scores[]>;

/**
 * Measures word impact after the main result is on screen, so the scores never wait for it.
 * It is the slowest step, so it is cancelled as soon as the result it describes is replaced.
 */
export function useWordImpact(result: SentimentResult | null, classify: Classify) {
  const [words, setWords] = useState<WordImpact[] | null>(null);

  useEffect(() => {
    setWords(null);
    if (!result) return;

    const outOfDate = new AbortController();
    measureWordImpact(result.text, result.scores, classify, outOfDate.signal).then(
      (measured) => {
        if (!outOfDate.signal.aborted) setWords(measured);
      },
      // A failure here also fails the main analysis, which already tells the visitor.
      () => {},
    );
    return () => outOfDate.abort();
  }, [result, classify]);

  return words;
}

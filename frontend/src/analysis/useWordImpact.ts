"use client";

import { useEffect, useState } from "react";
import type { Scores, SentimentResult } from "./types";
import { measureWordImpact, type WordImpact } from "./wordImpact";

type Classify = (texts: string[]) => Promise<Scores[]>;

/** Measures word impact after the main result is on screen, so the scores never wait for it. */
export function useWordImpact(result: SentimentResult | null, classify: Classify) {
  const [words, setWords] = useState<WordImpact[] | null>(null);

  useEffect(() => {
    setWords(null);
    if (!result) return;

    let outOfDate = false;
    measureWordImpact(result.text, result.scores, classify).then(
      (measured) => {
        if (!outOfDate) setWords(measured);
      },
      // A failure here also fails the main analysis, which already tells the visitor.
      () => {},
    );
    return () => {
      outOfDate = true;
    };
  }, [result, classify]);

  return words;
}

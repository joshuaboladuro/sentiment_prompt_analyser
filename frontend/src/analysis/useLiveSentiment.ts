"use client";

import { useEffect, useState } from "react";
import type { Scores, SentimentResult } from "./types";

export const DEBOUNCE_MS = 250;

type Classify = (texts: string[]) => Promise<Scores[]>;

/** Scores the text shortly after the visitor stops typing and drops answers that arrive out of date. */
export function useLiveSentiment(text: string, classify: Classify) {
  const [result, setResult] = useState<SentimentResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = text.trim();
    if (!trimmed) {
      setResult(null);
      setError(null);
      return;
    }

    let outOfDate = false;
    const timer = setTimeout(() => {
      classify([trimmed]).then(
        ([scores]) => {
          if (outOfDate) return;
          setResult({ text: trimmed, scores });
          setError(null);
        },
        (reason: Error) => {
          if (!outOfDate) setError(reason.message);
        },
      );
    }, DEBOUNCE_MS);

    return () => {
      outOfDate = true;
      clearTimeout(timer);
    };
  }, [text, classify]);

  return { result, error };
}

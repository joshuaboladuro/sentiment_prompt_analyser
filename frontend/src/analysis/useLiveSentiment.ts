"use client";

import { useEffect, useState } from "react";
import { splitSentences } from "./sentences";
import type { Analysis, Scores } from "./types";

export const DEBOUNCE_MS = 250;

type Classify = (texts: string[], signal?: AbortSignal) => Promise<Scores[]>;

async function analyse(text: string, classify: Classify, signal: AbortSignal): Promise<Analysis> {
  const sentences = splitSentences(text);
  const parts = sentences.length > 1 ? sentences : [];
  const [overall, ...perSentence] = await classify([text, ...parts], signal);
  return {
    overall: { text, scores: overall },
    sentences: parts.map((sentence, index) => ({ text: sentence, scores: perSentence[index] })),
  };
}

/**
 * Scores the text shortly after the visitor stops typing. Once the text changes, the scoring
 * of the old text is cancelled, so it cannot hold up the new one.
 */
export function useLiveSentiment(text: string, classify: Classify) {
  const [result, setResult] = useState<Analysis | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = text.trim();
    if (!trimmed) {
      setResult(null);
      setError(null);
      return;
    }

    const outOfDate = new AbortController();
    const timer = setTimeout(() => {
      analyse(trimmed, classify, outOfDate.signal).then(
        (analysis) => {
          if (outOfDate.signal.aborted) return;
          setResult(analysis);
          setError(null);
        },
        (reason: Error) => {
          if (!outOfDate.signal.aborted) setError(reason.message);
        },
      );
    }, DEBOUNCE_MS);

    return () => {
      outOfDate.abort();
      clearTimeout(timer);
    };
  }, [text, classify]);

  return { result, error };
}

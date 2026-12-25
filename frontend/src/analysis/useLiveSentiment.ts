"use client";

import { useEffect, useState } from "react";
import { splitSentences } from "./sentences";
import type { Analysis, Scores } from "./types";

export const DEBOUNCE_MS = 250;

type Classify = (texts: string[]) => Promise<Scores[]>;

async function analyse(text: string, classify: Classify): Promise<Analysis> {
  const sentences = splitSentences(text);
  const parts = sentences.length > 1 ? sentences : [];
  const [overall, ...perSentence] = await classify([text, ...parts]);
  return {
    overall: { text, scores: overall },
    sentences: parts.map((sentence, index) => ({ text: sentence, scores: perSentence[index] })),
  };
}

/** Scores the text shortly after the visitor stops typing and drops answers that arrive out of date. */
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

    let outOfDate = false;
    const timer = setTimeout(() => {
      analyse(trimmed, classify).then(
        (analysis) => {
          if (outOfDate) return;
          setResult(analysis);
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

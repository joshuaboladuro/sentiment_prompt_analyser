"use client";

import { useEffect, useRef, useState } from "react";
import type { Scores } from "./types";

type Classify = (texts: string[]) => Promise<Scores[]>;

/**
 * Scores each text the first time it is asked for and remembers the answer,
 * so a list that grows only pays for its new rows.
 */
export function useScoresFor(texts: string[], classify: Classify): ReadonlyMap<string, Scores> {
  const [scores, setScores] = useState<ReadonlyMap<string, Scores>>(new Map());
  const asked = useRef(new Set<string>());

  useEffect(() => {
    const fresh = [...new Set(texts)].filter((text) => !asked.current.has(text));
    if (fresh.length === 0) return;

    fresh.forEach((text) => asked.current.add(text));
    classify(fresh).then(
      (answers) =>
        setScores(
          (known) => new Map([...known, ...fresh.map((text, i) => [text, answers[i]] as const)]),
        ),
      // Forgotten rather than reported, so the texts are asked for again next time they show.
      () => fresh.forEach((text) => asked.current.delete(text)),
    );
  }, [texts, classify]);

  return scores;
}

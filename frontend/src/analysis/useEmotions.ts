"use client";

import { useEffect, useState } from "react";
import type { Emotion } from "./emotions";

type ReadEmotions = (texts: string[]) => Promise<Emotion[][]>;

/** Reads the emotions of a scored text. Null until the answer for this text has arrived. */
export function useEmotions(text: string | null, readEmotions: ReadEmotions) {
  const [emotions, setEmotions] = useState<Emotion[] | null>(null);

  useEffect(() => {
    setEmotions(null);
    if (!text) return;

    let outOfDate = false;
    readEmotions([text]).then(
      ([read]) => {
        if (!outOfDate) setEmotions(read);
      },
      // The emotion model's own status already tells the visitor it could not load.
      () => {},
    );
    return () => {
      outOfDate = true;
    };
  }, [text, readEmotions]);

  return emotions;
}

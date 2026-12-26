"use client";

import { useEffect, useState } from "react";

type Read<T> = (texts: string[], signal?: AbortSignal) => Promise<T[]>;

/** Asks a model about one text. Null until the answer for this text has arrived. */
export function useReading<T>(text: string | null, read: Read<T>) {
  const [reading, setReading] = useState<T | null>(null);

  useEffect(() => {
    setReading(null);
    if (!text) return;

    const outOfDate = new AbortController();
    read([text], outOfDate.signal).then(
      ([answer]) => {
        if (!outOfDate.signal.aborted) setReading(answer);
      },
      // The model's own status already tells the visitor it could not load.
      () => {},
    );
    return () => outOfDate.abort();
  }, [text, read]);

  return reading;
}

"use client";

import { useEffect, useState } from "react";

/** Asks a model about one text. Null until the answer for this text has arrived. */
export function useReading<T>(text: string | null, read: (texts: string[]) => Promise<T[]>) {
  const [reading, setReading] = useState<T | null>(null);

  useEffect(() => {
    setReading(null);
    if (!text) return;

    let outOfDate = false;
    read([text]).then(
      ([answer]) => {
        if (!outOfDate) setReading(answer);
      },
      // The model's own status already tells the visitor it could not load.
      () => {},
    );
    return () => {
      outOfDate = true;
    };
  }, [text, read]);

  return reading;
}

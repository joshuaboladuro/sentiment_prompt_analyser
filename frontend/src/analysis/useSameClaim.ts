"use client";

import { useCallback, useEffect, useState } from "react";
import { sameClaim } from "./claim";
import type { LabelGroup } from "./labels";

type ShareLabels = (texts: string[], groups: LabelGroup[]) => Promise<number[][][]>;

/**
 * How likely it is that one text follows from the other. Null until the answer has arrived.
 * Nothing is asked of the model, so nothing is downloaded, until `request` is called.
 */
export function useSameClaim(
  first: string | undefined,
  second: string | undefined,
  shareLabels: ShareLabels,
) {
  const [requested, setRequested] = useState(false);
  const [likelihood, setLikelihood] = useState<number | null>(null);

  useEffect(() => {
    setLikelihood(null);
    if (!requested || !first || !second) return;

    let outOfDate = false;
    sameClaim(first, second, shareLabels).then(
      (measured) => {
        if (!outOfDate) setLikelihood(measured);
      },
      // The model's own status already tells the visitor it could not load.
      () => {},
    );
    return () => {
      outOfDate = true;
    };
  }, [requested, first, second, shareLabels]);

  const request = useCallback(() => setRequested(true), []);

  return { requested, request, likelihood };
}

"use client";

import { useCallback, useMemo, useState } from "react";
import {
  BUILT_IN_GROUPS,
  ownLabelGroup,
  readGroups,
  type GroupReading,
  type LabelGroup,
} from "./labels";
import { useReading } from "./useReading";

type ShareLabels = (texts: string[], groups: LabelGroup[]) => Promise<number[][][]>;

/**
 * Reads intent, topic and tone for a text, plus any labels the visitor adds.
 * Nothing is asked of the model, so nothing is downloaded, until `request` is called.
 */
export function useLabels(text: string | null, shareLabels: ShareLabels) {
  const [requested, setRequested] = useState(false);
  const [ownLabels, setOwnLabels] = useState<string[]>([]);

  const groups = useMemo(() => {
    const own = ownLabelGroup(ownLabels);
    return own ? [...BUILT_IN_GROUPS, own] : BUILT_IN_GROUPS;
  }, [ownLabels]);

  const read = useCallback(
    async (texts: string[]): Promise<GroupReading[][]> => {
      const shares = await shareLabels(texts, groups);
      return shares.map((perGroup) => readGroups(groups, perGroup));
    },
    [shareLabels, groups],
  );
  const readings = useReading(requested ? text : null, read);
  const request = useCallback(() => setRequested(true), []);

  return { requested, request, readings, setOwnLabels };
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { addToHistory, loadHistory, saveHistory } from "./history";
import type { SentimentResult } from "./types";

/** A result counts as finished once it has stayed on screen this long, so half typed text is not saved. */
export const SETTLE_MS = 1500;

const browserStorage = () => localStorage;

/** Remembers recent results in this browser only. */
export function useHistory(result: SentimentResult | null) {
  const [history, setHistory] = useState<SentimentResult[]>([]);

  useEffect(() => {
    setHistory(loadHistory(browserStorage));
  }, []);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => {
      setHistory((current) => {
        const next = addToHistory(current, result);
        saveHistory(browserStorage, next);
        return next;
      });
    }, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [result]);

  const clear = useCallback(() => {
    saveHistory(browserStorage, []);
    setHistory([]);
  }, []);

  return { history, clear };
}

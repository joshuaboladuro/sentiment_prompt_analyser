import { useEffect, useRef, useState } from "react";

/** Long enough that sweeping across changes nothing, short enough to feel immediate at rest. */
export const SETTLE_MS = 110;

/** What the pointer has come to rest on. Passing over things on the way to somewhere else is ignored. */
export function usePointed<T>(): [T | null, (thing: T | null) => void] {
  const [settled, setSettled] = useState<T | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const point = (thing: T | null) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSettled(thing), SETTLE_MS);
  };
  return [settled, point];
}

"use client";

import { useEffect, useState } from "react";
import { looksForeign } from "./english";
import { loadOnce } from "./retry";

/** The weights are only fetched once there is something to check, so they never delay the scores. */
const loadModel = loadOnce(() => import("./english.json").then((file) => file.default));

/** How many messages are probably not in English. Nought until the check has loaded. */
export function useForeignCount(messages: string[]): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (messages.length === 0) {
      setCount(0);
      return;
    }
    let outOfDate = false;
    loadModel().then(
      (model) => {
        if (outOfDate) return;
        setCount(messages.filter((message) => looksForeign(message, model)).length);
      },
      // The scores stand without this note, so a failed download is not worth a message.
      () => {},
    );
    return () => {
      outOfDate = true;
    };
  }, [messages]);

  return count;
}

"use client";

import { useCallback, useState } from "react";
import { findModel } from "@/agent/models";
import { gatherEvidence, runLane, type Evidence, type Lane } from "./race";
import type { Library } from "./useLibrary";

export interface Race {
  question: string;
  evidence: Evidence | null;
  /** One lane per model, in the order they were picked. */
  lanes: { model: string; lane: Lane }[];
  /** The model whose answer the visitor kept, once they have chosen. */
  winner: string | null;
}

type Embed = (texts: string[]) => Promise<number[][]>;

/** Runs the picked models side by side on one question and records which answer was kept. */
export function useRace({ store, change, refresh }: Library, embed: Embed) {
  const [race, setRace] = useState<Race | null>(null);
  const [callsLeft, setCallsLeft] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (question: string, models: string[], useMemory: boolean) => {
      const current = store.current;
      if (!current) return;
      setError(null);
      setRace({
        question,
        evidence: null,
        lanes: models.map((model) => ({ model, lane: { state: "running" } })),
        winner: null,
      });
      try {
        const evidence = await gatherEvidence(question, current, embed, useMemory);
        setRace((shown) => shown && { ...shown, evidence });
        await Promise.all(
          models.map(async (id) => {
            const model = findModel(id);
            if (!model) return;
            const result = await runLane(model, question, evidence, current, embed);
            setRace(
              (shown) =>
                shown && {
                  ...shown,
                  lanes: shown.lanes.map((entry) =>
                    entry.model === id ? { ...entry, lane: result.lane } : entry,
                  ),
                },
            );
            const left = result.callsLeft;
            if (left !== null) setCallsLeft((known) => Math.min(known ?? left, left));
          }),
        );
        await refresh();
      } catch (reason) {
        setRace(null);
        setError(reason instanceof Error ? reason.message : "The question could not be asked.");
      }
    },
    [store, embed, refresh],
  );

  /** Marks the best answer and remembers it, so a similar question later starts from it. */
  const keep = useCallback(
    async (model: string) => {
      const entry = race?.lanes.find((lane) => lane.model === model);
      if (!race || race.winner || entry?.lane.state !== "answered") return;
      const { answer, entryId } = entry.lane;
      setRace({ ...race, winner: model });
      const [vector] = await embed([race.question]);
      await change(async (current) => {
        await current.markWinner(entryId);
        await current.remember(race.question, answer, vector);
      });
    },
    [race, embed, change],
  );

  const running = race?.lanes.some(({ lane }) => lane.state === "running") ?? false;
  return { race, running, callsLeft, error, run, keep };
}

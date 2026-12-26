"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { restingReason, sendTurn } from "./api";
import { NOTHING_TO_MEASURE, runCalls, toolsFor } from "./measureOnly";
import type { RestingReason } from "./protocol";
import { runAgent, type AgentEvent, type Exchange, type Outcome } from "./runAgent";

export interface ToolStep {
  id: string;
  name: string;
  input: Record<string, unknown>;
  /** Null while the tool is still running. */
  output: string | null;
}

/** "measured" is a run of the browser tools alone, with no model and so no written answer. */
export type RunOutcome = Outcome | { status: "measured" };

export interface Run {
  prompt: string;
  steps: ToolStep[];
  /** Null while the run is still going. */
  outcome: RunOutcome | null;
}

export type Availability =
  { state: "checking" } | { state: "ready" } | { state: "resting"; reason: RestingReason };

type RunTool = (name: string, input: Record<string, unknown>) => Promise<string>;

export function withEvent(steps: ToolStep[], event: AgentEvent): ToolStep[] {
  switch (event.type) {
    case "tool-started":
      return [...steps, { id: event.id, name: event.name, input: event.input, output: null }];
    case "tool-finished":
      return steps.map((step) => (step.id === event.id ? { ...step, output: event.output } : step));
    default:
      return steps;
  }
}

/** The latest request that got an answer, so one that failed does not lose the thread. */
export function lastExchange(runs: Run[]): Exchange | undefined {
  for (const { prompt, outcome } of [...runs].reverse()) {
    if (outcome?.status === "answered") return { prompt, answer: outcome.text };
  }
  return undefined;
}

function updateLast(runs: Run[], update: (run: Run) => Run): Run[] {
  return runs.map((run, position) => (position === runs.length - 1 ? update(run) : run));
}

/**
 * Runs one request at a time through the agent and keeps the conversation for the page.
 * The route is only contacted once the panel has been opened.
 */
export function useAgent(open: boolean, runTool: RunTool, model: string) {
  const [availability, setAvailability] = useState<Availability>({ state: "checking" });
  const [runs, setRuns] = useState<Run[]>([]);
  const [callsLeft, setCallsLeft] = useState<number | null>(null);
  const checked = useRef(false);

  useEffect(() => {
    if (!open || checked.current) return;
    checked.current = true;
    restingReason().then((reason) =>
      setAvailability(reason ? { state: "resting", reason } : { state: "ready" }),
    );
  }, [open]);

  const ask = useCallback(
    async (prompt: string) => {
      setRuns((current) => [...current, { prompt, steps: [], outcome: null }]);
      const outcome = await runAgent(prompt, {
        previous: lastExchange(runs),
        send: (messages) => sendTurn(messages, model),
        runTool,
        onEvent(event) {
          if (event.type === "calls-left") setCallsLeft(event.count);
          setRuns((current) =>
            updateLast(current, (run) => ({ ...run, steps: withEvent(run.steps, event) })),
          );
        },
      });
      setAvailability(
        outcome.status === "resting"
          ? { state: "resting", reason: outcome.reason }
          : { state: "ready" },
      );
      setRuns((current) => updateLast(current, (run) => ({ ...run, outcome })));
      return outcome;
    },
    [runs, runTool, model],
  );
  const measure = useCallback(
    async (prompt: string, hasMessages: boolean) => {
      const calls = toolsFor(prompt, hasMessages);
      setRuns((current) => [...current, { prompt, steps: [], outcome: null }]);
      await runCalls(calls, runTool, (event) =>
        setRuns((current) =>
          updateLast(current, (run) => ({ ...run, steps: withEvent(run.steps, event) })),
        ),
      );
      const outcome: RunOutcome =
        calls.length > 0
          ? { status: "measured" }
          : { status: "failed", message: NOTHING_TO_MEASURE };
      setRuns((current) => updateLast(current, (run) => ({ ...run, outcome })));
    },
    [runTool],
  );
  const startAgain = useCallback(() => setRuns([]), []);

  return { availability, runs, callsLeft, ask, measure, startAgain };
}

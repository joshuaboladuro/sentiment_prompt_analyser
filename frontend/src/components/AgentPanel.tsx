"use client";

import { useCallback, useState, type FormEvent } from "react";
import { MAX_TEXT_LENGTH, VISITOR_DAILY_CALLS } from "@/agent/limits";
import { DEFAULT_MODEL, MODELS } from "@/agent/models";
import type { RestingReason } from "@/agent/protocol";
import { runTool, type Analysers } from "@/agent/runTool";
import { useAgent, type Availability, type Run } from "@/agent/useAgent";
import type { ModelStatus } from "@/analysis/client";
import { openStore } from "@/library/openStore";
import { AgentRun } from "./AgentRun";
import { BUTTON, QUIET_BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { RESTING_DETAIL } from "./restingDetail";
import { HEADING } from "./textStyle";

interface ExampleRequest {
  name: string;
  prompt: string;
  /** Whether it asks about the messages loaded in the Search tab. */
  aboutMessages?: boolean;
}

const EXAMPLE_REQUESTS: ExampleRequest[] = [
  {
    name: "Explain a score",
    prompt:
      'Explain why this reads as negative: "The update broke everything again and support never replied."',
  },
  {
    name: "Rewrite more positively",
    prompt:
      'Rewrite this to sound more positive and score both versions: "Your order is late and we cannot say when it will arrive."',
  },
  {
    name: "Summarise the themes",
    prompt: "Summarise the main themes in the messages I loaded in the Search tab.",
    aboutMessages: true,
  },
  {
    name: "Ask about loaded messages",
    prompt: "What are people unhappy about in the messages I loaded in the Search tab?",
    aboutMessages: true,
  },
];

/** Whether messages are being turned into vectors for a request about them. */
type Reading = "idle" | "reading" | "failed";

const MEASURE = "Measure without AI";

const PRIVACY_WHEN_ASKING =
  "Text leaves your browser here: your request and the tool results go to the model you picked, and this app stores nothing on a server. That model plans and writes. The numbers in the steps are measured by the small models in your browser, and a figure in the answer that no step measured is pointed out.";
const PRIVACY_WHILE_RESTING =
  "While the AI is resting, nothing you type here leaves your browser. The small models on this page do the measuring. When the AI is back, this tab sends your request and the tool results to the model you pick, and this app stores nothing on a server.";

const openLibrary = async () => (await openStore()).store;

interface Props extends Omit<Analysers, "openLibrary"> {
  /** Whether the tab is showing. The AI route is not contacted before it first is. */
  open: boolean;
  labelStatus: ModelStatus;
  /** Held by the app so another tab can hand over a request to ask. */
  prompt: string;
  onPrompt: (prompt: string) => void;
  /** Loads some messages, so a request about them works before the Search tab has been used. */
  onReadMessages: () => Promise<void>;
}

/** A request to explain one message, short enough to fit in the box whatever the message. */
export function explainRequest(message: string): string {
  const opening = 'Explain how this message reads and why: "';
  return `${opening}${message.slice(0, MAX_TEXT_LENGTH - opening.length - 1)}"`;
}

function canAsk(availability: Availability): boolean {
  if (availability.state === "resting") return availability.reason === "unavailable";
  return availability.state === "ready";
}

export function AgentPanel({
  open,
  labelStatus,
  prompt,
  onPrompt,
  onReadMessages,
  ...analysers
}: Props) {
  const { classify, readEmotions, shareLabels, embed, groupByMeaning, searchIndex } = analysers;
  const runBrowserTool = useCallback(
    (name: string, input: Record<string, unknown>) =>
      runTool(name, input, {
        classify,
        readEmotions,
        shareLabels,
        embed,
        groupByMeaning,
        searchIndex,
        openLibrary,
      }),
    [classify, readEmotions, shareLabels, embed, groupByMeaning, searchIndex],
  );
  const [model, setModel] = useState(DEFAULT_MODEL);
  const [reading, setReading] = useState<Reading>("idle");
  const { availability, runs, callsLeft, ask, measure, startAgain } = useAgent(
    open,
    runBrowserTool,
    model,
  );

  const running = runs.at(-1)?.outcome === null;
  const request = prompt.trim();
  const measureOnly = availability.state === "resting" && !canAsk(availability);

  async function pick(example: ExampleRequest) {
    onPrompt(example.prompt);
    if (!example.aboutMessages || searchIndex || reading === "reading") return;
    setReading("reading");
    try {
      await onReadMessages();
      setReading("idle");
    } catch {
      setReading("failed");
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    onPrompt("");
    if (measureOnly) measure(request, searchIndex !== null);
    else ask(request);
  }

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
      <Card>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <textarea
            value={prompt}
            onChange={(event) => onPrompt(event.target.value)}
            placeholder={
              runs.length > 0 && !measureOnly
                ? "Ask a follow up..."
                : "Ask for something in plain English, with the text in quotes..."
            }
            rows={5}
            maxLength={MAX_TEXT_LENGTH}
            aria-label="What to ask the AI"
            className="w-full resize-none bg-transparent text-lg leading-relaxed text-zinc-900 placeholder:text-zinc-500 focus:outline-none dark:placeholder:text-zinc-400 dark:text-zinc-100"
          />
          <div className="flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <button
              type="submit"
              disabled={
                !request || running || reading === "reading" || availability.state === "checking"
              }
              className={BUTTON}
            >
              {running ? "Working..." : measureOnly ? MEASURE : "Ask"}
            </button>
            {!measureOnly && (
              <label className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-300">
                Model
                <select
                  value={model}
                  onChange={(event) => setModel(event.target.value)}
                  disabled={running}
                  className="rounded-lg border border-zinc-200 bg-white px-2 py-2 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  {MODELS.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {runs.length > 0 && !running && (
              <button type="button" onClick={startAgain} className={QUIET_BUTTON}>
                Start again
              </button>
            )}
            {callsLeft !== null && (
              <span className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                {callsLeft} of {VISITOR_DAILY_CALLS} AI calls left for you today
              </span>
            )}
          </div>
        </form>

        <div className="mt-6">
          <p className={HEADING}>Try one</p>
          <ul className="flex flex-wrap gap-2">
            {EXAMPLE_REQUESTS.map((example) => (
              <li key={example.name}>
                <button
                  type="button"
                  onClick={() => pick(example)}
                  className="rounded-xl border border-zinc-200 px-3 py-1.5 text-left text-sm text-zinc-600 transition hover:border-zinc-400 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-zinc-50"
                >
                  {example.name}
                </button>
              </li>
            ))}
          </ul>
          <p role="status" className="mt-3 text-sm text-zinc-600 empty:hidden dark:text-zinc-300">
            {describeLoaded(searchIndex?.messages.length ?? 0, reading)}
          </p>
        </div>

        <p className="mt-6 text-xs text-zinc-500 dark:text-zinc-400">
          {measureOnly ? PRIVACY_WHILE_RESTING : PRIVACY_WHEN_ASKING}
        </p>
      </Card>

      <Card aria-live="polite" aria-label="AI answer">
        {availability.state === "resting" && (
          <Resting reason={availability.reason} canMeasure={measureOnly} />
        )}
        {runs.length === 0 && availability.state !== "resting" && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Ask for an explanation, a rewrite or a summary. The model chooses which tools to run,
            they run in your browser, and each step appears here with its numbers.
          </p>
        )}
        {runs.length > 0 && (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {runs.map((run, position) => (
              <div key={position} className="py-6 first:pt-0 last:pb-0">
                <AgentRun
                  run={run}
                  sources={shownBefore(runs.slice(0, position + 1))}
                  labelStatus={labelStatus}
                />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function describeLoaded(count: number, reading: Reading): string | null {
  if (reading === "reading") return "Reading the messages in your browser...";
  if (count > 0)
    return `${count} messages are loaded in the Search tab. Swap them for yours there.`;
  if (reading === "failed") return "The messages could not be read. Check them in the Search tab.";
  return null;
}

function Resting({ reason, canMeasure }: { reason: RestingReason; canMeasure: boolean }) {
  return (
    <div role="status" className="mb-4 last:mb-0">
      <p className="font-medium text-zinc-700 dark:text-zinc-200">
        AI features are resting, the rest still works.
      </p>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{RESTING_DETAIL[reason]}</p>
      {canMeasure && (
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          {MEASURE} still runs the same tools on the text you put in quotes and shows their numbers
          here. You get the measurements, just not a written answer.
        </p>
      )}
    </div>
  );
}

/** Everything an answer may fairly quote a figure from: the requests and the steps so far. */
function shownBefore(runs: Run[]): string[] {
  return runs.flatMap(({ prompt, steps }) => [prompt, ...steps.map((step) => step.output ?? "")]);
}

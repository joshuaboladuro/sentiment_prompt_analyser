"use client";

import {
  CircleHelp,
  MessagesSquare,
  PenLine,
  RotateCcw,
  Shapes,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { MAX_TEXT_LENGTH, VISITOR_DAILY_CALLS } from "@/agent/limits";
import { DEFAULT_MODEL, MODELS } from "@/agent/models";
import type { RestingReason } from "@/agent/protocol";
import { runTool, type Analysers } from "@/agent/runTool";
import { useAgent, type Availability, type Run } from "@/agent/useAgent";
import type { ModelStatus } from "@/analysis/client";
import { openStore } from "@/library/openStore";
import { AgentRun } from "./AgentRun";
import { BUTTON, ICON_BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { RESTING_DETAIL } from "./restingDetail";

interface ExampleRequest {
  name: string;
  icon: LucideIcon;
  prompt: string;
  /** Whether it asks about the messages loaded in the Search tab. */
  aboutMessages?: boolean;
}

const EXAMPLE_REQUESTS: ExampleRequest[] = [
  {
    name: "Explain a score",
    icon: CircleHelp,
    prompt:
      'Explain why this reads as negative: "The update broke everything again and support never replied."',
  },
  {
    name: "Rewrite more positively",
    icon: PenLine,
    prompt:
      'Rewrite this to sound more positive and score both versions: "Your order is late and we cannot say when it will arrive."',
  },
  {
    name: "Summarise the themes",
    icon: Shapes,
    prompt: "Summarise the main themes in the messages I loaded in the Search tab.",
    aboutMessages: true,
  },
  {
    name: "Ask about loaded messages",
    icon: MessagesSquare,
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
  onPrompt: Dispatch<SetStateAction<string>>;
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

  async function submit(event: FormEvent) {
    event.preventDefault();
    onPrompt("");
    if (measureOnly) {
      await measure(request, searchIndex !== null);
      return;
    }
    const { status } = await ask(request);
    // Back in the box to try again, unless something else has been typed there since.
    if (status !== "answered") onPrompt((typed) => typed || request);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Card aria-live="polite" aria-label="AI answer">
        {availability.state === "resting" && (
          <Resting reason={availability.reason} canMeasure={measureOnly} />
        )}
        {runs.length === 0 ? (
          <Welcome onPick={pick} />
        ) : (
          <div className="space-y-10">
            {runs.map((run, position) => (
              <AgentRun
                key={position}
                run={run}
                sources={shownBefore(runs.slice(0, position + 1))}
                labelStatus={labelStatus}
              />
            ))}
          </div>
        )}
      </Card>

      <Card>
        <form onSubmit={submit} className="space-y-3">
          <textarea
            value={prompt}
            onChange={(event) => onPrompt(event.target.value)}
            placeholder={
              runs.length > 0 && !measureOnly
                ? "Ask a follow up..."
                : "Ask anything about a message, with the text in quotes..."
            }
            rows={3}
            maxLength={MAX_TEXT_LENGTH}
            aria-label="What to ask the AI"
            className="w-full resize-none bg-transparent text-lg leading-relaxed text-ink placeholder:text-muted focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2">
            {!measureOnly && (
              <select
                value={model}
                onChange={(event) => setModel(event.target.value)}
                disabled={running}
                aria-label="Model"
                className="rounded-lg bg-sunken px-3 py-2 text-sm font-medium text-ink"
              >
                {MODELS.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            )}
            {runs.length > 0 && !running && (
              <button
                type="button"
                onClick={startAgain}
                title="Start again"
                className={ICON_BUTTON}
              >
                <RotateCcw size={16} aria-hidden />
                <span className="sr-only">Start again</span>
              </button>
            )}
            {callsLeft !== null && (
              <span className="text-xs tabular-nums text-muted">
                {callsLeft} of {VISITOR_DAILY_CALLS} AI calls left for you today
              </span>
            )}
            <button
              type="submit"
              disabled={
                !request || running || reading === "reading" || availability.state === "checking"
              }
              className={`${BUTTON} ml-auto`}
            >
              {running ? "Working..." : measureOnly ? MEASURE : "Ask"}
            </button>
          </div>
          <p role="status" className="text-sm text-soft empty:hidden">
            {describeLoaded(searchIndex?.messages.length ?? 0, reading)}
          </p>
        </form>
      </Card>

      <details className="px-1 text-xs text-muted">
        <summary>What gets sent, and where</summary>
        <p className="mt-2 leading-relaxed">
          {measureOnly ? PRIVACY_WHILE_RESTING : PRIVACY_WHEN_ASKING}
        </p>
      </details>
    </div>
  );
}

function Welcome({ onPick }: { onPick: (example: ExampleRequest) => void }) {
  return (
    <div className="py-2">
      <p className="text-xl font-medium">What would you like to know?</p>
      <p className="mt-1 text-sm text-muted">
        The model chooses which tools to run, and they run in your browser.
      </p>
      <ul className="mt-5 grid gap-2 sm:grid-cols-2">
        {EXAMPLE_REQUESTS.map((example) => (
          <li key={example.name}>
            <button
              type="button"
              onClick={() => onPick(example)}
              className="flex w-full items-center gap-3 rounded-lg bg-sunken px-4 py-3.5 text-left text-sm font-medium transition hover:bg-track"
            >
              <example.icon size={18} aria-hidden className="shrink-0 text-muted" />
              {example.name}
            </button>
          </li>
        ))}
      </ul>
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
    <div role="status" className="mb-6 rounded-lg bg-sunken px-4 py-3">
      <p className="font-medium text-soft">AI features are resting, the rest still works.</p>
      <p className="mt-1 text-sm text-muted">{RESTING_DETAIL[reason]}</p>
      {canMeasure && (
        <p className="mt-1 text-sm text-muted">
          {MEASURE} still runs the same tools on the text you put in quotes, or on the messages you
          loaded, and shows their numbers here. You get the measurements, just not a written answer.
        </p>
      )}
    </div>
  );
}

/** Everything an answer may fairly quote a figure from: the requests and the steps so far. */
function shownBefore(runs: Run[]): string[] {
  return runs.flatMap(({ prompt, steps }) => [prompt, ...steps.map((step) => step.output ?? "")]);
}

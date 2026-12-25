"use client";

import { useState, type FormEvent } from "react";
import type { ModelStatus } from "@/analysis/client";
import { MAX_OWN_LABELS, parseOwnLabels, type GroupReading } from "@/analysis/labels";
import { formatTenths } from "@/analysis/percent";
import metrics from "../../public/models/labels/metrics.json";
import { BUTTON, QUIET_BUTTON } from "./buttonStyle";
import { waitingMessage } from "./waitingMessage";

const RUNNERS_UP_SHOWN = 2;
const MODEL_CARD_URL =
  "https://huggingface.co/MoritzLaurer/xtremedistil-l6-h256-zeroshot-v1.1-all-33";
const MEASURED_URL =
  "https://github.com/joshuaboladuro/sentiment_prompt_analyser/tree/main/training#how-often-it-picks-the-right-topic";
const LINK = "underline hover:text-zinc-600 dark:hover:text-zinc-300";

const HEADING = "mb-3 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400";

function sentenceCase(label: string): string {
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function GroupRow({ reading }: { reading: GroupReading }) {
  const [top, ...rest] = reading.ranked;
  const runnersUp = rest
    .slice(0, RUNNERS_UP_SHOWN)
    .map((share) => `${sentenceCase(share.label)} ${formatTenths(share.tenths)}`);

  return (
    <li>
      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
        <span>
          <span className="text-zinc-500 dark:text-zinc-400">{reading.name}</span>{" "}
          <span className="font-medium text-zinc-800 dark:text-zinc-100">
            {sentenceCase(top.label)}
          </span>
        </span>
        <span className="font-semibold tabular-nums text-zinc-800 dark:text-zinc-100">
          {formatTenths(top.tenths)}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
        <div
          className="h-full rounded-full bg-indigo-500 transition-[width] duration-500"
          style={{ width: `${top.tenths / 10}%` }}
        />
      </div>
      <p className="mt-1 text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
        {runnersUp.join(" · ")}
      </p>
    </li>
  );
}

function OwnLabelsForm({ onSubmit }: { onSubmit: (labels: string[]) => void }) {
  const [typed, setTyped] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit(parseOwnLabels(typed));
  }

  return (
    <form onSubmit={submit} className="mt-4">
      <label htmlFor="own-labels" className="text-xs text-zinc-500 dark:text-zinc-400">
        Try your own labels, two to {MAX_OWN_LABELS}, separated by commas
      </label>
      <div className="mt-1.5 flex gap-2">
        <input
          id="own-labels"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          placeholder="refund, late delivery, praise"
          className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-transparent px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:border-zinc-400 dark:border-zinc-700 dark:text-zinc-100"
        />
        <button type="submit" className={QUIET_BUTTON}>
          Score
        </button>
      </div>
    </form>
  );
}

interface Props {
  requested: boolean;
  onRequest: () => void;
  /** Null while the labels for the current text are not known yet. */
  readings: GroupReading[] | null;
  status: ModelStatus;
  onOwnLabels: (labels: string[]) => void;
}

export function LabelView({ requested, onRequest, readings, status, onOwnLabels }: Props) {
  if (!requested) {
    return (
      <div>
        <h2 className={HEADING}>Intent, topic and tone</h2>
        <p className="mb-3 text-sm text-zinc-600 dark:text-zinc-300">
          A second small model can read what this message is doing, what it is about and how it
          sounds. It is a 26 MB download, so it only loads when you ask for it.
        </p>
        <button type="button" onClick={onRequest} className={BUTTON}>
          Read intent, topic and tone
        </button>
      </div>
    );
  }

  return (
    <div>
      <h2 className={HEADING}>Intent, topic and tone</h2>
      {readings ? (
        <ul className="space-y-3">
          {readings.map((reading) => (
            <GroupRow key={reading.name} reading={reading} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          {waitingMessage(status, "label", "Reading intent, topic and tone...")}
        </p>
      )}
      <OwnLabelsForm onSubmit={onOwnLabels} />
      <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
        A{" "}
        <a href={MODEL_CARD_URL} target="_blank" rel="noreferrer" className={LINK}>
          zero shot model
        </a>{" "}
        weighs each label against the text and shares 100% between the labels of a group. The top
        label is the best fit of those offered, not a certainty. On{" "}
        {metrics.examples.toLocaleString("en-GB")} public customer support requests about billing,
        delivery or contacting support, it picked the right topic{" "}
        {(metrics.accuracy * 100).toFixed(1)}% of the time with all {metrics.labels.length} topics
        on offer (
        <a href={MEASURED_URL} target="_blank" rel="noreferrer" className={LINK}>
          how it was measured
        </a>
        ). The other topics, intent and tone have not been measured, so read them as a guide.
      </p>
    </div>
  );
}

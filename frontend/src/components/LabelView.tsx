"use client";

import { Tags } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { ModelStatus } from "@/analysis/client";
import { MAX_OWN_LABELS, parseOwnLabels, type GroupReading } from "@/analysis/labels";
import { formatTenths } from "@/analysis/percent";
import intent from "@/evals/intent.json";
import tone from "@/evals/tone.json";
import metrics from "../../public/models/labels/metrics.json";
import { QUIET_BUTTON } from "./buttonStyle";
import { Meter } from "./Meter";
import { Section } from "./Section";
import { waitingMessage } from "./waitingMessage";

const RUNNERS_UP_SHOWN = 2;
const MODEL_CARD_URL =
  "https://huggingface.co/MoritzLaurer/xtremedistil-l6-h256-zeroshot-v1.1-all-33";
const MEASURED_URL =
  "https://github.com/joshuaboladuro/sentiment_prompt_analyser/tree/main/training#how-often-it-picks-the-right-topic";
const LINK = "underline hover:text-ink";

const TITLE = "Intent, topic and tone";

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
          <span className="text-muted">{reading.name}</span>{" "}
          <span className="font-medium text-ink">{sentenceCase(top.label)}</span>
        </span>
        <span className="font-semibold tabular-nums text-ink">{formatTenths(top.tenths)}</span>
      </div>
      <Meter value={top.tenths / 1000} />
      <p className="mt-1 text-xs tabular-nums text-muted">{runnersUp.join(" · ")}</p>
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
      <label htmlFor="own-labels" className="text-xs text-muted">
        Try your own labels, two to {MAX_OWN_LABELS}, separated by commas
      </label>
      <div className="mt-1.5 flex gap-2">
        <input
          id="own-labels"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          placeholder="refund, late delivery, praise"
          className="min-w-0 flex-1 rounded-lg border border-line bg-transparent px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-accent"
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
      <Section
        title={TITLE}
        info="A second small model reads what this message is doing, what it is about and how it sounds. It is a 26 MB download, so it only loads when you ask for it."
      >
        <button type="button" onClick={onRequest} className={QUIET_BUTTON}>
          <Tags size={16} aria-hidden />
          Read intent, topic and tone
        </button>
      </Section>
    );
  }

  const info = (
    <>
      A{" "}
      <a href={MODEL_CARD_URL} target="_blank" rel="noreferrer" className={LINK}>
        zero shot model
      </a>{" "}
      weighs each label against the text and shares 100% between the labels of a group. The top
      label is the best fit of those offered, not a certainty. On{" "}
      {metrics.examples.toLocaleString("en-GB")} public customer support requests about billing,
      delivery or contacting support, it picked the right topic{" "}
      {(metrics.accuracy * 100).toFixed(1)}% of the time with all {metrics.labels.length} topics on
      offer (
      <a href={MEASURED_URL} target="_blank" rel="noreferrer" className={LINK}>
        how it was measured
      </a>
      ). Averaged over six kinds of public text it picked the right intent{" "}
      {(intent.right * 100).toFixed(1)}% of the time, and over three kinds the right tone{" "}
      {(tone.right * 100).toFixed(1)}%. It is quick to call a plain message angry. The other topics
      and tones have not been measured, so read them as a guide.
    </>
  );

  return (
    <Section title={TITLE} info={info}>
      {readings ? (
        <ul className="space-y-3">
          {readings.map((reading) => (
            <GroupRow key={reading.name} reading={reading} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">
          {waitingMessage(status, "label", "Reading intent, topic and tone...")}
        </p>
      )}
      <OwnLabelsForm onSubmit={onOwnLabels} />
    </Section>
  );
}

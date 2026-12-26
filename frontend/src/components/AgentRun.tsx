import { unmeasuredFigures } from "@/agent/numberCheck";
import { inputNames } from "@/agent/runTool";
import type { Run, ToolStep } from "@/agent/useAgent";
import type { ModelStatus } from "@/analysis/client";
import { AnswerText } from "./AnswerText";
import { HEADING } from "./textStyle";
import { UnmeasuredNote } from "./UnmeasuredNote";
import { waitingMessage } from "./waitingMessage";

const STEP_NAMES: Record<string, string> = {
  classify: "Scored the sentiment",
  compare: "Compared the two versions",
  emotions: "Read the emotions",
  labels: "Read the intent, topic and tone",
  sentences: "Scored each sentence",
  word_impact: "Measured each word",
  search: "Searched the loaded messages",
  themes: "Grouped the loaded messages into themes",
  library: "Searched your library",
  recall: "Looked through the answers you kept",
};

interface Props {
  run: Run;
  /** Everything shown so far, which is all a figure in the answer may come from. */
  sources: string[];
  labelStatus: ModelStatus;
}

/** One request with the steps taken and the answer they led to. */
export function AgentRun({ run, sources, labelStatus }: Props) {
  const { prompt, steps, outcome } = run;
  return (
    <div className="space-y-6">
      <div>
        <h2 className={HEADING}>You asked</h2>
        <p className="break-words text-sm text-zinc-800 dark:text-zinc-200">{prompt}</p>
      </div>

      {steps.length > 0 && (
        <div>
          <h2 className={HEADING}>Steps</h2>
          <ol className="space-y-4">
            {steps.map((step, position) => (
              <StepRow key={step.id} step={step} number={position + 1} labelStatus={labelStatus} />
            ))}
          </ol>
        </div>
      )}

      {outcome === null && steps.every((step) => step.output !== null) && (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Thinking...</p>
      )}
      {outcome?.status === "answered" && (
        <div>
          <h2 className={HEADING}>Answer</h2>
          <AnswerText text={outcome.text} />
          <UnmeasuredNote figures={unmeasuredFigures(outcome.text, sources)} />
        </div>
      )}
      {outcome?.status === "measured" && (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No AI wrote an answer and nothing left your browser. These are the numbers the tools
          measured.
        </p>
      )}
      {outcome?.status === "failed" && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {outcome.message}
        </p>
      )}
    </div>
  );
}

interface StepRowProps {
  step: ToolStep;
  number: number;
  labelStatus: ModelStatus;
}

function StepRow({ step, number, labelStatus }: StepRowProps) {
  // Read by name, because a model may write the inputs in any order.
  const inputs = inputNames(step.name)
    .map((name) => step.input[name])
    .filter((value) => typeof value === "string");
  const waiting =
    step.name === "labels" ? waitingMessage(labelStatus, "label", "Working...") : "Working...";

  return (
    <li className="flex gap-3">
      <span
        aria-hidden
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold tabular-nums text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"
      >
        {number}
      </span>
      <div className="min-w-0 text-sm">
        <p className="font-medium text-zinc-800 dark:text-zinc-100">
          {STEP_NAMES[step.name] ?? step.name}
        </p>
        {inputs.map((input, index) => (
          <p key={index} className="break-words text-zinc-500 dark:text-zinc-400">
            &ldquo;{input}&rdquo;
          </p>
        ))}
        <p className="mt-1 whitespace-pre-wrap break-words tabular-nums text-zinc-700 dark:text-zinc-300">
          {step.output ?? waiting}
        </p>
      </div>
    </li>
  );
}

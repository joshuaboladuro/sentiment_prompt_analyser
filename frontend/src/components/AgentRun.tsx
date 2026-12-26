import { Check, ChevronDown, LoaderCircle } from "lucide-react";
import { unmeasuredFigures } from "@/agent/numberCheck";
import { losesPoint, swappedRewrite } from "@/agent/rewriteCheck";
import { inputNames } from "@/agent/runTool";
import { ANSWER_CHECK_ID } from "@/agent/runAgent";
import { stepScores } from "@/agent/stepScores";
import type { Run, ToolStep } from "@/agent/useAgent";
import type { ModelStatus } from "@/analysis/client";
import { AnswerText } from "./AnswerText";
import { LabelSplit } from "./LabelSplit";
import { LostPointNote, RewriteNote, UnmeasuredNote } from "./UnmeasuredNote";
import { waitingMessage } from "./waitingMessage";

const STEP_NAMES: Record<string, string> = {
  classify: "Scored the sentiment",
  compare: "Compared the two versions",
  emotions: "Read the emotions",
  labels: "Read the intent, topic and tone",
  sentences: "Scored each sentence",
  word_impact: "Measured each word",
  search: "Searched the loaded messages",
  totals: "Counted the loaded messages",
  themes: "Grouped the loaded messages into themes",
  library: "Searched your library",
  recall: "Looked through the answers you kept",
};

/** These wait for a model that is only downloaded once something asks for it. */
const NEEDS_LABEL_MODEL = ["labels", "compare"];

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
      <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-sunken px-4 py-2.5">
        <h2 className="sr-only">You asked</h2>
        <p className="break-words">{prompt}</p>
      </div>

      {steps.length > 0 && (
        <div>
          <h2 className="sr-only">Steps</h2>
          <ol className="space-y-1.5">
            {steps.map((step) => (
              <StepRow key={step.id} step={step} labelStatus={labelStatus} />
            ))}
          </ol>
        </div>
      )}

      {outcome === null && steps.every((step) => step.output !== null) && (
        <p className="text-sm text-muted">Thinking...</p>
      )}
      {outcome?.status === "answered" && (
        <div>
          <h2 className="sr-only">Answer</h2>
          <AnswerText text={outcome.text} />
          <UnmeasuredNote figures={unmeasuredFigures(outcome.text, sources)} />
          <RewriteNote
            remeasured={steps.some(({ id }) => id === ANSWER_CHECK_ID)}
            swapped={swappedRewrite(prompt, steps, outcome.text)?.after ?? null}
          />
          {losesPoint(prompt, steps, outcome.text) && <LostPointNote />}
        </div>
      )}
      {outcome?.status === "measured" && (
        <p className="text-sm text-muted">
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
  labelStatus: ModelStatus;
}

function StepRow({ step, labelStatus }: StepRowProps) {
  // Read by name, because a model may write the inputs in any order.
  const inputs = inputNames(step.name)
    .map((name) => step.input[name])
    .filter((value) => typeof value === "string");
  const waiting = NEEDS_LABEL_MODEL.includes(step.name)
    ? waitingMessage(labelStatus, "label", "Working...")
    : "Working...";
  const scored = stepScores(step.output ?? "");

  return (
    <li className="rounded-lg border border-line text-sm">
      <details className="group">
        <summary className="flex list-none items-center gap-2.5 px-3 py-2 [&::-webkit-details-marker]:hidden">
          {step.output === null ? (
            <LoaderCircle size={16} aria-hidden className="shrink-0 animate-spin text-muted" />
          ) : (
            <Check
              size={16}
              aria-hidden
              className="shrink-0 text-emerald-700 dark:text-emerald-400"
            />
          )}
          <span className="font-medium">
            {step.id === ANSWER_CHECK_ID
              ? "Measured the version in the answer"
              : (STEP_NAMES[step.name] ?? step.name)}
          </span>
          <ChevronDown
            size={16}
            aria-hidden
            className="ml-auto shrink-0 text-muted transition group-open:rotate-180"
          />
        </summary>
        <div className="space-y-1 px-3 pb-3 pl-[2.4rem]">
          {inputs.map((input, index) => (
            <p key={index} className="break-words text-muted">
              &ldquo;{input}&rdquo;
            </p>
          ))}
          <p className="whitespace-pre-wrap break-words tabular-nums text-soft">
            {step.output ?? waiting}
          </p>
        </div>
      </details>
      {scored.length > 0 && (
        <div className="grid gap-4 px-3 pb-3 pl-[2.4rem] sm:grid-cols-2">
          {scored.map(({ version, scores }) => (
            <div key={version}>
              {version && <p className="mb-1.5 text-xs text-muted">{version}</p>}
              <LabelSplit shares={scores} />
            </div>
          ))}
        </div>
      )}
    </li>
  );
}

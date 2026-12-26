import type { ComponentProps } from "react";
import type { ModelStatus } from "@/analysis/client";
import type { Emotion } from "@/analysis/emotions";
import { readMixed } from "@/analysis/mixed";
import type { Analysis } from "@/analysis/types";
import { QUIET_BUTTON } from "./buttonStyle";
import { EmotionView } from "./EmotionView";
import { InShort } from "./InShort";
import { LabelView } from "./LabelView";
import { MixedNote } from "./MixedNote";
import { ResultCard } from "./ResultCard";

interface Props {
  result: Analysis | null;
  /** Null while the emotions are still being read. */
  emotions: Emotion[] | null;
  emotionStatus: ModelStatus;
  labels: ComponentProps<typeof LabelView>;
  error: string | null;
  hasText: boolean;
  status: ModelStatus;
  onTryExample: () => void;
}

interface HintProps {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}

function Hint({ title, children, action }: HintProps) {
  return (
    <div className="flex h-full min-h-56 flex-col items-center justify-center text-center">
      <p className="font-medium text-zinc-700 dark:text-zinc-200">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-zinc-500 dark:text-zinc-400">{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ResultPanel({
  result,
  emotions,
  emotionStatus,
  labels,
  error,
  hasText,
  status,
  onTryExample,
}: Props) {
  if (hasText && status.phase === "error") {
    return (
      <Hint title="The model did not load">
        Your text is still here. Choose try again at the top of the page and it will be scored.
      </Hint>
    );
  }
  if (error) {
    return (
      <div role="alert" className="text-sm text-red-700 dark:text-red-400">
        {error}
      </div>
    );
  }
  if (result) {
    const mixed = readMixed(result.sentences);
    return (
      <div className="space-y-8">
        <ResultCard result={result.overall} />
        <InShort
          scores={result.overall.scores}
          sentencesDisagree={mixed !== null}
          emotions={emotions}
          labels={labels.readings}
        />
        {mixed && <MixedNote mixed={mixed} />}
        <EmotionView emotions={emotions} status={emotionStatus} />
        <LabelView {...labels} />
      </div>
    );
  }
  if (hasText && status.phase === "loading") {
    return (
      <Hint title="Almost there">Your scores will appear as soon as the model has loaded.</Hint>
    );
  }
  return (
    <Hint
      title="Nothing to score yet"
      action={
        <button type="button" onClick={onTryExample} className={QUIET_BUTTON}>
          Try an example
        </button>
      }
    >
      Type a message or pick an example. The scores update as you type.
    </Hint>
  );
}

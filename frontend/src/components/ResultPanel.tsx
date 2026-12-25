import type { ComponentProps } from "react";
import type { ModelStatus } from "@/analysis/client";
import type { Emotion } from "@/analysis/emotions";
import { readMixed } from "@/analysis/mixed";
import type { Analysis } from "@/analysis/types";
import type { WordImpact } from "@/analysis/wordImpact";
import { EmotionView } from "./EmotionView";
import { InShort } from "./InShort";
import { LabelView } from "./LabelView";
import { MixedNote } from "./MixedNote";
import { ResultCard } from "./ResultCard";
import { SentenceBreakdown } from "./SentenceBreakdown";
import { WordImpactView } from "./WordImpactView";

interface Props {
  result: Analysis | null;
  /** Null while the words are still being measured. */
  words: WordImpact[] | null;
  /** Null while the emotions are still being read. */
  emotions: Emotion[] | null;
  emotionStatus: ModelStatus;
  labels: ComponentProps<typeof LabelView>;
  error: string | null;
  hasText: boolean;
  status: ModelStatus;
}

function Hint({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex h-full min-h-56 flex-col items-center justify-center text-center">
      <p className="font-medium text-zinc-700 dark:text-zinc-200">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-zinc-500 dark:text-zinc-400">{children}</p>
    </div>
  );
}

export function ResultPanel({
  result,
  words,
  emotions,
  emotionStatus,
  labels,
  error,
  hasText,
  status,
}: Props) {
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
        <WordImpactView words={words} />
        {result.sentences.length > 0 && <SentenceBreakdown sentences={result.sentences} />}
      </div>
    );
  }
  if (hasText && status.phase === "loading") {
    return (
      <Hint title="Almost there">Your scores will appear as soon as the model has loaded.</Hint>
    );
  }
  return (
    <Hint title="Nothing to score yet">
      Type a message or pick an example. The scores update as you type.
    </Hint>
  );
}

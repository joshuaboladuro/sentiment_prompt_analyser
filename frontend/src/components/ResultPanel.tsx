import type { ModelStatus } from "@/analysis/client";
import type { Analysis } from "@/analysis/types";
import type { WordImpact } from "@/analysis/wordImpact";
import { ResultCard } from "./ResultCard";
import { SentenceBreakdown } from "./SentenceBreakdown";
import { WordImpactView } from "./WordImpactView";

interface Props {
  result: Analysis | null;
  /** Null while the words are still being measured. */
  words: WordImpact[] | null;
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

export function ResultPanel({ result, words, error, hasText, status }: Props) {
  if (error) {
    return (
      <div role="alert" className="text-sm text-negative">
        {error}
      </div>
    );
  }
  if (result) {
    return (
      <div className="space-y-8">
        <ResultCard result={result.overall} />
        {words && <WordImpactView words={words} />}
        {result.sentences.length > 0 && <SentenceBreakdown sentences={result.sentences} />}
      </div>
    );
  }
  if (hasText && status.phase === "loading") {
    return <Hint title="Almost there">Your scores will appear as soon as the model has loaded.</Hint>;
  }
  return (
    <Hint title="Nothing to score yet">
      Type a message or pick an example. The scores update as you type.
    </Hint>
  );
}

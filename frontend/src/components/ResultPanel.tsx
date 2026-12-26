import type { ComponentProps } from "react";
import type { ModelStatus } from "@/analysis/client";
import type { Emotion } from "@/analysis/emotions";
import { looksForeign } from "@/analysis/language";
import { readMixed } from "@/analysis/mixed";
import type { Analysis } from "@/analysis/types";
import { QUIET_BUTTON } from "./buttonStyle";
import { EmojiNote } from "./EmojiNote";
import { EmotionView } from "./EmotionView";
import { InShort } from "./InShort";
import { LabelView } from "./LabelView";
import { LanguageNote } from "./LanguageNote";
import { MixedNote } from "./MixedNote";
import { percentLoaded } from "./ModelProgress";
import { ResultCard } from "./ResultCard";
import { ScoreRing } from "./ScoreRing";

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
  /** What sits in the middle of the empty ring. */
  centre?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}

function Hint({ title, centre, children, action }: HintProps) {
  return (
    <div className="flex flex-col items-center gap-1 py-4 text-center">
      <div className="mb-4">
        <ScoreRing scores={null}>
          {centre && <span className="text-3xl font-semibold tabular-nums">{centre}</span>}
        </ScoreRing>
      </div>
      <p className="font-medium text-soft">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-muted">{children}</p>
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
      <div className="space-y-7">
        <ResultCard result={result.overall} />
        <LanguageNote foreign={Number(looksForeign(result.overall.text))} total={1} />
        <EmojiNote texts={[result.overall.text]} />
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
      <Hint title="Almost there" centre={`${percentLoaded(status)}%`}>
        Your scores will appear as soon as the model has loaded.
      </Hint>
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
      The scores update as you type.
    </Hint>
  );
}

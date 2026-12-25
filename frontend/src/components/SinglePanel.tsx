"use client";

import { useEffect, useRef, useState } from "react";
import type { ModelStatus } from "@/analysis/client";
import type { Emotion } from "@/analysis/emotions";
import type { LabelGroup } from "@/analysis/labels";
import { readSharedText } from "@/analysis/shareLink";
import type { Scores } from "@/analysis/types";
import { useReading } from "@/analysis/useReading";
import { useHistory } from "@/analysis/useHistory";
import { useLabels } from "@/analysis/useLabels";
import { useLiveSentiment } from "@/analysis/useLiveSentiment";
import { useWordImpact } from "@/analysis/useWordImpact";
import { Card } from "./Card";
import { CopyLinkButton } from "./CopyLinkButton";
import { ExampleChips } from "./ExampleChips";
import { MIXED_EXAMPLE } from "./examples";
import { HistoryList } from "./HistoryList";
import { ResultPanel } from "./ResultPanel";
import { ScoreAnnouncement } from "./ScoreAnnouncement";
import { TextDetail } from "./TextDetail";

const MAX_LENGTH = 2000;

interface Props {
  status: ModelStatus;
  classify: (texts: string[]) => Promise<Scores[]>;
  emotionStatus: ModelStatus;
  readEmotions: (texts: string[]) => Promise<Emotion[][]>;
  labelStatus: ModelStatus;
  shareLabels: (texts: string[], groups: LabelGroup[]) => Promise<number[][][]>;
  /** Opens the Ask AI tab with a request about the message. */
  onAskAi: (message: string) => void;
}

export function SinglePanel({
  status,
  classify,
  emotionStatus,
  readEmotions,
  labelStatus,
  shareLabels,
  onAskAi,
}: Props) {
  const [text, setText] = useState("");
  const { result, error } = useLiveSentiment(text, classify);
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    // On a slow connection the box can be typed in before the scripts arrive.
    // That text is on the page but not in state, and the next render would wipe it.
    const alreadyThere = readSharedText(window.location.hash, MAX_LENGTH) ?? box.current?.value;
    if (alreadyThere) setText(alreadyThere);
  }, []);

  const words = useWordImpact(result?.overall ?? null, classify);
  const emotions = useReading(result?.overall.text ?? null, readEmotions);
  const labels = useLabels(result?.overall.text ?? null, shareLabels);
  const { history, clear } = useHistory(result?.overall ?? null);

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr]">
      <Card className="flex flex-col gap-4">
        <textarea
          ref={box}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Type or paste a message..."
          rows={5}
          maxLength={MAX_LENGTH}
          aria-label="Text to analyse"
          className="w-full resize-none bg-transparent text-lg leading-relaxed text-zinc-900 placeholder:text-zinc-500 focus:outline-none dark:placeholder:text-zinc-400 dark:text-zinc-100"
        />
        <div className="flex items-center justify-between border-t border-zinc-100 pt-3 text-xs text-zinc-500 dark:text-zinc-400 dark:border-zinc-800">
          <span className="tabular-nums">
            {text.length}/{MAX_LENGTH}
          </span>
          {text && (
            <span className="flex gap-4">
              <button
                type="button"
                onClick={() => onAskAi(text.trim())}
                className="font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                Ask AI
              </button>
              <CopyLinkButton text={text} />
              <button
                type="button"
                onClick={() => setText("")}
                className="font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                Clear
              </button>
            </span>
          )}
        </div>
      </Card>

      {/* Sits second in the markup so that on a phone the scores appear right under the text box. */}
      <Card className="lg:col-start-2 lg:row-span-3 lg:row-start-1" aria-label="Result">
        <ScoreAnnouncement result={result?.overall ?? null} />
        <ResultPanel
          result={result}
          emotions={emotions}
          emotionStatus={emotionStatus}
          labels={{
            requested: labels.requested,
            onRequest: labels.request,
            readings: labels.readings,
            status: labelStatus,
            onOwnLabels: labels.setOwnLabels,
          }}
          error={error}
          hasText={text.trim().length > 0}
          status={status}
          onTryExample={() => setText(MIXED_EXAMPLE)}
        />
      </Card>

      {/* On a laptop the words and sentences sit under the text they point into, which also keeps the two columns near the same length. */}
      {result && !error && (
        <Card className="lg:col-start-1" aria-label="In the text">
          <TextDetail words={words} sentences={result.sentences} />
        </Card>
      )}

      <Card className="space-y-6 lg:col-start-1">
        <ExampleChips onPick={setText} />
        <HistoryList history={history} onPick={setText} onClear={clear} />
      </Card>
    </div>
  );
}

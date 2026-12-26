"use client";

import { Sparkles, X } from "lucide-react";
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
import { ICON_BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { CopyLinkButton } from "./CopyLinkButton";
import { ExampleChips } from "./ExampleChips";
import { EXAMPLES, MIXED_EXAMPLE } from "./examples";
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
  /** Called when a shared link is opened in a tab that already has the page. */
  onSharedLink: () => void;
}

export function SinglePanel({
  status,
  classify,
  emotionStatus,
  readEmotions,
  labelStatus,
  shareLabels,
  onAskAi,
  onSharedLink,
}: Props) {
  const [text, setText] = useState("");
  const { result, error } = useLiveSentiment(text, classify);
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    // On a slow connection the box can be typed in before the scripts arrive.
    // That text is on the page but not in state, and the next render would wipe it.
    const alreadyThere = readSharedText(window.location.hash, MAX_LENGTH) ?? box.current?.value;
    // Opening on an example shows what the page does before anyone has to type.
    setText(alreadyThere || MIXED_EXAMPLE);
  }, []);

  useEffect(() => {
    // Only the part after the # differs between shared links, so the browser does not load the page again.
    const openSharedLink = () => {
      const shared = readSharedText(window.location.hash, MAX_LENGTH);
      if (!shared) return;
      setText(shared);
      onSharedLink();
    };
    window.addEventListener("hashchange", openSharedLink);
    return () => window.removeEventListener("hashchange", openSharedLink);
  }, [onSharedLink]);

  const words = useWordImpact(result?.overall ?? null, classify);
  const emotions = useReading(result?.overall.text ?? null, readEmotions);
  const labels = useLabels(result?.overall.text ?? null, shareLabels);
  const { history, clear } = useHistory(result && text !== MIXED_EXAMPLE ? result.overall : null);

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr]">
      <Card className="flex flex-col gap-4">
        <textarea
          ref={box}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onFocus={(event) => {
            // The first key pressed then replaces the opening example instead of adding to it.
            if (text === MIXED_EXAMPLE) event.target.select();
          }}
          placeholder="Type or paste a message..."
          rows={4}
          maxLength={MAX_LENGTH}
          aria-label="Text to analyse"
          className="w-full resize-none bg-transparent text-xl leading-relaxed text-ink placeholder:text-muted focus:outline-none"
        />
        <div className="flex min-h-9 items-center gap-1">
          <span className="mr-auto text-xs tabular-nums text-muted">
            {text.length}/{MAX_LENGTH}
          </span>
          {text && (
            <>
              <button
                type="button"
                onClick={() => onAskAi(text.trim())}
                title="Ask AI"
                className={ICON_BUTTON}
              >
                <Sparkles size={16} aria-hidden />
                <span className="sr-only">Ask AI</span>
              </button>
              <CopyLinkButton text={text} />
              <button
                type="button"
                onClick={() => setText("")}
                title="Clear"
                className={ICON_BUTTON}
              >
                <X size={16} aria-hidden />
                <span className="sr-only">Clear</span>
              </button>
            </>
          )}
        </div>
        <div className="border-t border-line pt-4">
          <ExampleChips examples={EXAMPLES} label="Examples to try" onPick={setText} />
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

      {history.length > 0 && (
        <Card className="lg:col-start-1">
          <HistoryList history={history} onPick={setText} onClear={clear} />
        </Card>
      )}
    </div>
  );
}

"use client";

import { useState } from "react";
import { useAnalysis } from "@/analysis/useAnalysis";
import { useLiveSentiment } from "@/analysis/useLiveSentiment";
import { useWordImpact } from "@/analysis/useWordImpact";
import { ExampleChips } from "./ExampleChips";
import { ModelProgress } from "./ModelProgress";
import { ResultPanel } from "./ResultPanel";

const MAX_LENGTH = 2000;
const CARD =
  "rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900";

export function SentimentApp() {
  const { status, classify } = useAnalysis();
  const [text, setText] = useState("");
  const { result, error } = useLiveSentiment(text, classify);
  const words = useWordImpact(result?.overall ?? null, classify);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <section className={`${CARD} flex flex-col gap-4`}>
        <textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Type or paste a message..."
          rows={5}
          maxLength={MAX_LENGTH}
          aria-label="Text to analyse"
          className="w-full resize-none bg-transparent text-lg leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100"
        />
        <div className="flex items-center justify-between border-t border-zinc-100 pt-3 text-xs text-zinc-400 dark:border-zinc-800">
          <span className="tabular-nums">
            {text.length}/{MAX_LENGTH}
          </span>
          {text && (
            <button
              type="button"
              onClick={() => setText("")}
              className="font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              Clear
            </button>
          )}
        </div>
        <ModelProgress status={status} />
      </section>

      {/* Sits second in the markup so that on a phone the scores appear right under the text box. */}
      <section
        className={`${CARD} lg:col-start-2 lg:row-span-2 lg:row-start-1`}
        aria-live="polite"
        aria-label="Result"
      >
        <ResultPanel
          result={result}
          words={words}
          error={error}
          hasText={text.trim().length > 0}
          status={status}
        />
      </section>

      <section className={CARD}>
        <ExampleChips onPick={setText} />
      </section>
    </div>
  );
}

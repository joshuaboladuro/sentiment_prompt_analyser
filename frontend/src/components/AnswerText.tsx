"use client";

import { lazy, Suspense } from "react";

interface Props {
  text: string;
}

function PlainText({ text }: Props) {
  return <p className="whitespace-pre-wrap break-words">{text}</p>;
}

// The parser is only downloaded by visitors who get an answer from a language model.
// If that download fails the answer still shows, just without its formatting.
const AnswerMarkdown = lazy(() => import("./AnswerMarkdown").catch(() => ({ default: PlainText })));

/** What a language model wrote, with the Markdown it may use turned into formatting. */
export function AnswerText({ text }: Props) {
  return (
    <div className="leading-relaxed text-zinc-900 dark:text-zinc-100">
      <Suspense fallback={<PlainText text={text} />}>
        <AnswerMarkdown text={text} />
      </Suspense>
    </div>
  );
}

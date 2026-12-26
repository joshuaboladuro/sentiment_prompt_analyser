"use client";

import { useState } from "react";
import { LETTERS, QUESTIONS, SCORES, missedBy } from "@/study/study";
import { BUTTON } from "./buttonStyle";
import { Card } from "./Card";

/** The questions most models tripped on come first, so the quiz opens with the interesting ones. */
const ORDER = QUESTIONS.map((_, index) => index).sort(
  (a, b) => missedBy(b).length - missedBy(a).length,
);

/** Lets a visitor answer the study's questions and see which models got each one wrong. */
export function StudyQuiz() {
  const [place, setPlace] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const index = ORDER[place];
  const { skill, text, question, options, answer } = QUESTIONS[index];
  const missed = missedBy(index);

  const pick = (letter: string) => {
    if (picked) return;
    setPicked(letter);
    if (letter === answer) setRight((count) => count + 1);
  };
  const next = () => {
    if (place === ORDER.length - 1) setRight(0);
    setPlace((place + 1) % ORDER.length);
    setPicked(null);
  };

  return (
    <Card aria-label="Try the questions">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold text-ink">Can you beat the models?</h2>
        <p className="text-sm tabular-nums text-muted">
          Question {place + 1} of {ORDER.length}, {right} right so far
        </p>
      </div>
      <p className="mt-1 text-sm text-muted">
        {skill}. The ones that caught the most models come first.
      </p>
      <blockquote className="mt-5 text-xl leading-relaxed text-ink">{text}</blockquote>
      <p className="mt-4 text-soft">{question}</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {options.map((option, position) => {
          const letter = LETTERS[position];
          const isAnswer = picked !== null && letter === answer;
          const isWrongPick = picked === letter && letter !== answer;
          return (
            <button
              key={option}
              type="button"
              onClick={() => pick(letter)}
              aria-disabled={picked !== null}
              className={`rounded-lg border px-4 py-2.5 text-left text-sm transition ${
                isAnswer
                  ? "border-emerald-600 bg-emerald-50 text-emerald-950 dark:border-emerald-500 dark:bg-emerald-950 dark:text-emerald-50"
                  : isWrongPick
                    ? "border-red-600 bg-red-50 text-red-950 dark:border-red-500 dark:bg-red-950 dark:text-red-50"
                    : "border-line text-ink"
              } ${picked === null ? "hover:border-muted" : "cursor-default"}`}
            >
              {option}
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="my-4 min-h-[3rem] text-sm text-soft">
        {picked && (
          <p>
            {picked === answer
              ? "Right."
              : `Not quite. The answer is "${options[LETTERS.indexOf(answer)]}".`}{" "}
            {missed.length === 0
              ? `All ${SCORES.length} models got this one.`
              : `${missed.length} of ${SCORES.length} models got it wrong: ${missed.join(", ")}.`}
          </p>
        )}
      </div>
      {picked && (
        <button type="button" onClick={next} className={BUTTON}>
          {place === ORDER.length - 1 ? "Start again" : "Next question"}
        </button>
      )}
    </Card>
  );
}

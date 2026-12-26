"use client";

import { useState } from "react";
import { formatPoints, formatTenths, toTenths } from "@/analysis/percent";
import { LABELS, type Scores } from "@/analysis/types";
import { MAX_WORDS, type WordImpact } from "@/analysis/wordImpact";
import { LABEL_STYLE, withAlpha } from "./labelStyle";

type MeasuredWord = WordImpact & { impact: number; without: Scores };

const STRONGEST_SHOWN = 3;
/** Changes smaller than one point are noise, so they are neither listed nor used to set the scale. */
const SMALLEST_SHOWN = 0.01;
const STRONGEST_TINT = 0.5;

function tint(impact: number, strongest: number): string {
  const { color } = impact > 0 ? LABEL_STYLE.positive : LABEL_STYLE.negative;
  return withAlpha(color, Math.min(1, Math.abs(impact) / strongest) * STRONGEST_TINT);
}

function direction(impact: number): string {
  return impact > 0 ? "towards positive" : "towards negative";
}

const HEADING = "mb-3 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400";

function WithoutWord({ word }: { word: MeasuredWord }) {
  const tenths = toTenths(word.without);
  return (
    <p role="status" className="mt-3 text-sm text-zinc-600 dark:text-zinc-300">
      Without <span className="font-medium text-zinc-800 dark:text-zinc-100">{word.text}</span>:{" "}
      <span className="tabular-nums">
        {LABELS.map((label) => `${LABEL_STYLE[label].name} ${formatTenths(tenths[label])}`).join(
          ", ",
        )}
      </span>
    </p>
  );
}

/** Pass null while the words are still being measured. */
export function WordImpactView({ words }: { words: WordImpact[] | null }) {
  // Held as the word itself, so a pick lapses once the text is measured again.
  const [picked, setPicked] = useState<WordImpact | null>(null);

  if (!words) {
    return (
      <div>
        <h2 className={HEADING}>What drove the score</h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Measuring each word...</p>
      </div>
    );
  }

  const measured = words.filter((word): word is MeasuredWord => word.without !== null);
  if (measured.length === 0) return null;

  const strongest = Math.max(SMALLEST_SHOWN, ...measured.map((word) => Math.abs(word.impact)));
  const ranked = measured
    .filter((word) => Math.abs(word.impact) >= SMALLEST_SHOWN)
    .sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact))
    .slice(0, STRONGEST_SHOWN);
  const wordCount = words.filter((word) => word.isWord).length;
  const shown = measured.find((word) => word === picked);

  return (
    <div>
      <h2 className={HEADING}>What drove the score</h2>
      <p className="leading-8 text-zinc-800 dark:text-zinc-200">
        {words.map((word, index) =>
          word.impact === null ? (
            <span key={index}>{word.text}</span>
          ) : (
            <button
              key={index}
              type="button"
              aria-pressed={word === picked}
              onClick={() => setPicked(word === picked ? null : word)}
              title={`${formatPoints(word.impact)} points ${direction(word.impact)}`}
              className="max-w-full rounded px-0.5 py-1 aria-pressed:ring-2 aria-pressed:ring-zinc-500"
              style={{ background: tint(word.impact, strongest) }}
            >
              {word.text}
            </button>
          ),
        )}
      </p>
      {shown && <WithoutWord word={shown} />}
      {ranked.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm">
          {ranked.map((word, index) => (
            <li key={index} className="flex justify-between gap-3">
              <span className="min-w-0 font-medium text-zinc-800 dark:text-zinc-200">
                {word.text}
              </span>
              <span className="shrink-0 tabular-nums text-zinc-500 dark:text-zinc-400">
                {formatPoints(word.impact)} points {direction(word.impact)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
        Each word is removed in turn and the text is scored again. Points are the change in positive
        minus negative, so a single word can move it by up to 200. Green words pushed it towards
        positive, red towards negative. Pick a word to see the scores without it.
        {wordCount > MAX_WORDS && ` Only the first ${MAX_WORDS} words are tested.`}
      </p>
    </div>
  );
}

"use client";

import { useState } from "react";
import { formatPoints, formatTenths, toTenths } from "@/analysis/percent";
import { LABELS, type Scores } from "@/analysis/types";
import { MAX_WORDS, type WordImpact } from "@/analysis/wordImpact";
import { LABEL_STYLE, withAlpha } from "./labelStyle";
import { Section } from "./Section";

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

const TITLE = "What drove the score";

function WithoutWord({ word }: { word: MeasuredWord }) {
  const tenths = toTenths(word.without);
  return (
    <p role="status" className="mt-3 text-sm text-soft">
      Without <span className="font-medium text-ink">{word.text}</span>:{" "}
      <span className="tabular-nums">
        {LABELS.map((label) => `${LABEL_STYLE[label].name} ${formatTenths(tenths[label])}`).join(
          ", ",
        )}
      </span>
    </p>
  );
}

/** Grows from the middle: right for a push towards positive, left for one towards negative. */
function ImpactBar({ impact }: { impact: number }) {
  const { color } = impact > 0 ? LABEL_STYLE.positive : LABEL_STYLE.negative;
  const width = `${Math.min(1, Math.abs(impact)) * 50}%`;
  const side = impact > 0 ? { left: "50%" } : { right: "50%" };
  return (
    <span aria-hidden className="relative h-1.5 rounded-full bg-track">
      <span
        className="absolute inset-y-0 rounded-full"
        style={{ ...side, width, background: color }}
      />
    </span>
  );
}

/** Pass null while the words are still being measured. */
export function WordImpactView({ words }: { words: WordImpact[] | null }) {
  // Held as the word itself, so a pick lapses once the text is measured again.
  const [picked, setPicked] = useState<WordImpact | null>(null);
  const [pointed, setPointed] = useState<WordImpact | null>(null);

  if (!words) {
    return (
      <Section title={TITLE}>
        <p className="text-sm text-muted">Measuring each word...</p>
      </Section>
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

  const info = (
    <>
      Each word is removed in turn and the text is scored again. Points are the change in positive
      minus negative, so a single word can move it by up to 200. Green words pushed it towards
      positive, red towards negative. Pick a word to see the scores without it.
      {wordCount > MAX_WORDS && ` Only the first ${MAX_WORDS} words are tested.`}
    </>
  );

  return (
    <Section title={TITLE} info={info}>
      <p className="text-lg leading-10 text-ink">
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
              onPointerEnter={() => setPointed(word)}
              onPointerLeave={() => setPointed(null)}
              className="max-w-full rounded-md px-1 py-1 transition-transform hover:-translate-y-1 hover:scale-110 aria-pressed:ring-2 aria-pressed:ring-muted motion-reduce:transform-none"
              style={{ background: tint(word.impact, strongest) }}
            >
              {word.text}
            </button>
          ),
        )}
      </p>
      {shown && <WithoutWord word={shown} />}
      {ranked.length > 0 && (
        <ul className="mt-4 space-y-2 text-sm">
          {ranked.map((word, index) => (
            <li
              key={index}
              className={`-mx-2 grid grid-cols-[1fr_1fr_4rem] items-center gap-3 rounded-md px-2 py-0.5 transition ${
                word === pointed ? "bg-sunken" : ""
              }`}
            >
              <span className="min-w-0 font-medium text-ink">{word.text}</span>
              <ImpactBar impact={word.impact / strongest} />
              <span className="text-right tabular-nums text-soft">
                {formatPoints(word.impact)}
                <span className="sr-only"> points {direction(word.impact)}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

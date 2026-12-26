"use client";

import { useState } from "react";
import { summarise, type BatchResult } from "@/analysis/batch";
import type { Grouping } from "@/analysis/grouping";
import type { Projection } from "@/analysis/projection";
import { buildIndex } from "@/analysis/search";
import {
  MIN_THEME_SIZE,
  SIMILARITY_LINES,
  themeNames,
  themeOfEachMessage,
  type Theme,
} from "@/analysis/themes";
import { BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { LabelSplit } from "./LabelSplit";
import { MessageMap } from "./MessageMap";
import { Section } from "./Section";

const [strictest, broadest] = [SIMILARITY_LINES[0], SIMILARITY_LINES[SIMILARITY_LINES.length - 1]];
const INFO = `Messages are grouped by the average cosine similarity between their sentence embeddings. Two groups join while that is at least ${broadest.toFixed(2)}, or a stricter line up to ${strictest.toFixed(2)} when that sets the groups of this batch clearly further apart. Groups of fewer than ${MIN_THEME_SIZE} are left out. The words on each theme are the ones it uses more than the other messages do.`;

export interface ThemePanelProps {
  results: BatchResult[];
  /** Null until the messages have been grouped. */
  themes: Theme[] | null;
  onThemes: (themes: Theme[]) => void;
  embed: (texts: string[]) => Promise<number[][]>;
  groupByMeaning: (embeddings: number[][]) => Promise<Grouping>;
}

export function ThemePanel({ results, themes, onThemes, embed, groupByMeaning }: ThemePanelProps) {
  const [done, setDone] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [projection, setProjection] = useState<Projection | null>(null);

  const messages = results.map((result) => result.text);

  const run = async () => {
    setError(null);
    setDone(0);
    try {
      const { embeddings } = await buildIndex(messages, embed, setDone);
      const grouping = await groupByMeaning(embeddings);
      setProjection(grouping.projection);
      onThemes(grouping.themes);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The messages could not be grouped.");
    } finally {
      setDone(null);
    }
  };

  return (
    <Card aria-label="Themes">
      <Section title="Themes" info={INFO}>
        {themes ? (
          <>
            <ThemeList themes={themes} results={results} />
            {projection && (
              <MessageMap
                results={results}
                projection={projection}
                themeOf={themeOfEachMessage(messages, themes)}
              />
            )}
          </>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <button type="button" onClick={run} disabled={done !== null} className={BUTTON}>
              {done === null ? "Group similar messages" : `Reading ${done} of ${results.length}`}
            </button>
            <p className="text-sm text-muted">Finds messages that say the same kind of thing.</p>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        )}
      </Section>
    </Card>
  );
}

function ThemeList({ themes, results }: { themes: Theme[]; results: BatchResult[] }) {
  const names = themeNames(
    results.map((result) => result.text),
    themes,
  );
  const grouped = themes.reduce((sum, theme) => sum + theme.members.length, 0);

  return (
    <div className="mt-3">
      {themes.length === 0 ? (
        <p className="text-sm text-muted">
          No theme found. A theme needs at least {MIN_THEME_SIZE} messages that mean similar things.
        </p>
      ) : (
        <ol className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {themes.map((theme, position) => (
            <ThemeCard key={position} theme={theme} results={results} name={names[position]} />
          ))}
        </ol>
      )}
      <p className="mt-4 text-xs text-muted">
        {grouped} of {results.length} messages fell into a theme.
      </p>
    </div>
  );
}

interface ThemeCardProps {
  theme: Theme;
  results: BatchResult[];
  name: string;
}

function ThemeCard({ theme, results, name }: ThemeCardProps) {
  const members = theme.members.map((position) => results[position]);
  const shareOfBatch = ((members.length / results.length) * 100).toFixed(1);

  return (
    <li className="min-w-0 rounded-lg bg-sunken p-4">
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold capitalize text-ink">{name}</span>
        <span className="shrink-0 tabular-nums text-muted">
          {members.length} messages, {shareOfBatch}%
        </span>
      </p>
      <p className="mt-2 text-sm text-soft">&ldquo;{members[0].text}&rdquo;</p>
      <div className="mt-3">
        <LabelSplit shares={summarise(members).shares} />
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-muted">All {members.length} messages</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-soft">
          {members.map((member, position) => (
            <li key={position}>{member.text}</li>
          ))}
        </ul>
      </details>
    </li>
  );
}

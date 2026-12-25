"use client";

import { useState } from "react";
import { summarise, type BatchResult } from "@/analysis/batch";
import { formatTenths, toTenths } from "@/analysis/percent";
import type { Grouping } from "@/analysis/grouping";
import type { Projection } from "@/analysis/projection";
import { buildIndex } from "@/analysis/search";
import {
  MIN_SIMILARITY,
  MIN_THEME_SIZE,
  themeNames,
  themeOfEachMessage,
  type Theme,
} from "@/analysis/themes";
import { LABELS } from "@/analysis/types";
import { BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { DistributionBar } from "./DistributionBar";
import { LABEL_STYLE } from "./labelStyle";
import { MessageMap } from "./MessageMap";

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
      <h2 className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        Themes
      </h2>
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
          <p className="max-w-xl text-sm text-zinc-500 dark:text-zinc-400">
            Finds messages that say the same kind of thing, even in different words, and shows how
            each group feels.
          </p>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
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
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          No theme found. A theme needs at least {MIN_THEME_SIZE} messages that mean similar things.
        </p>
      ) : (
        <ol className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {themes.map((theme, position) => (
            <ThemeCard key={position} theme={theme} results={results} name={names[position]} />
          ))}
        </ol>
      )}
      <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
        {grouped} of {results.length} messages fell into a theme. Messages are grouped while the
        average cosine similarity between their sentence embeddings is at least{" "}
        {MIN_SIMILARITY.toFixed(2)}, and groups of fewer than {MIN_THEME_SIZE} are left out. The
        words on each theme are the ones it uses more than the other messages do.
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
  const { shares } = summarise(members);
  const tenths = toTenths(shares);
  const shareOfBatch = ((members.length / results.length) * 100).toFixed(1);

  return (
    <li className="min-w-0 rounded-xl border border-zinc-100 p-4 dark:border-zinc-800">
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold capitalize text-zinc-900 dark:text-zinc-100">{name}</span>
        <span className="shrink-0 tabular-nums text-zinc-500 dark:text-zinc-400">
          {members.length} messages, {shareOfBatch}%
        </span>
      </p>
      <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
        &ldquo;{members[0].text}&rdquo;
      </p>
      <div className="mt-3">
        <DistributionBar scores={shares} thin />
      </div>
      <p className="mt-2 flex flex-wrap gap-x-3 text-xs tabular-nums">
        {LABELS.map((label) => (
          <span key={label} className={LABEL_STYLE[label].text}>
            {LABEL_STYLE[label].name} {formatTenths(tenths[label])}
          </span>
        ))}
      </p>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-zinc-500 dark:text-zinc-400">
          All {members.length} messages
        </summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-zinc-700 dark:text-zinc-300">
          {members.map((member, position) => (
            <li key={position}>{member.text}</li>
          ))}
        </ul>
      </details>
    </li>
  );
}

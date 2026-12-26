"use client";

import { useState } from "react";
import type { BatchResult } from "@/analysis/batch";
import { rowOrder, type LabelFilter } from "@/analysis/batchRows";
import { formatTenths, toTenths } from "@/analysis/percent";
import { LABELS, topLabel, type Label } from "@/analysis/types";
import { QUIET_BUTTON } from "./buttonStyle";
import { DistributionBar } from "./DistributionBar";
import { LABEL_STYLE } from "./labelStyle";

const FILTERS: LabelFilter[] = ["all", ...LABELS];
/** A long batch would otherwise push everything under the table dozens of screens down a phone. */
const PAGE_SIZE = 50;

interface Props {
  results: BatchResult[];
  /** How many messages have each label as their top score. */
  counts: Record<Label, number>;
}

export function BatchTable({ results, counts }: Props) {
  const [filter, setFilter] = useState<LabelFilter>("all");
  const [sortBy, setSortBy] = useState<Label | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);

  const rows = rowOrder(results, filter, sortBy);
  const shown = rows.slice(0, limit);
  const showFiltered = (option: LabelFilter) => {
    setFilter(option);
    setLimit(PAGE_SIZE);
  };
  const countOf = (option: LabelFilter) => (option === "all" ? results.length : counts[option]);

  return (
    <div className="mt-8">
      <div role="group" aria-label="Show messages labelled" className="flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={filter === option}
            onClick={() => showFiltered(option)}
            className={`rounded-full border px-3 py-1 text-sm transition ${
              filter === option
                ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                : "border-zinc-200 text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-200 dark:hover:border-zinc-500"
            }`}
          >
            {option === "all" ? "All" : LABEL_STYLE[option].name}{" "}
            <span
              className={`tabular-nums ${filter === option ? "opacity-70" : "text-zinc-500 dark:text-zinc-400"}`}
            >
              {countOf(option)}
            </span>
          </button>
        ))}
      </div>

      {/* Focusable so the table can be scrolled sideways from the keyboard on a narrow screen. */}
      <div
        role="region"
        aria-label="Scores for each message"
        tabIndex={0}
        className="mt-4 overflow-x-auto"
      >
        <table className="w-full min-w-[42rem] text-left text-sm">
          <thead className="text-xs uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            <tr>
              <th className="pb-2 pr-4 font-medium">Message</th>
              <th className="pb-2 pr-4 font-medium">Label</th>
              <th className="pb-2 pr-4 font-medium">Emotion</th>
              {LABELS.map((label) => (
                <th
                  key={label}
                  aria-sort={sortBy === label ? "descending" : "none"}
                  className="pb-2 pl-4 text-right font-medium"
                >
                  <button
                    type="button"
                    onClick={() => setSortBy(sortBy === label ? null : label)}
                    title={sortBy === label ? "Back to the order given" : `Most ${label} first`}
                    className="whitespace-nowrap uppercase tracking-wide hover:text-zinc-900 dark:hover:text-zinc-100"
                  >
                    {LABEL_STYLE[label].name}
                    <span aria-hidden className={sortBy === label ? "" : "invisible"}>
                      {" \u2193"}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {shown.map((position) => (
              <ResultRow key={position} result={results[position]} />
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="py-4 text-sm text-zinc-500 dark:text-zinc-400">
            No message in this batch has that label.
          </p>
        )}
      </div>

      {rows.length > PAGE_SIZE && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p role="status" className="text-sm text-zinc-600 dark:text-zinc-300">
            Showing {shown.length} of {rows.length} messages. The download has every one.
          </p>
          {shown.length < rows.length && (
            <>
              <button
                type="button"
                onClick={() => setLimit(limit + PAGE_SIZE)}
                className={QUIET_BUTTON}
              >
                Show {Math.min(PAGE_SIZE, rows.length - shown.length)} more
              </button>
              <button type="button" onClick={() => setLimit(rows.length)} className={QUIET_BUTTON}>
                Show all {rows.length}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function ResultRow({ result }: { result: BatchResult }) {
  const label = topLabel(result.scores);
  const tenths = toTenths(result.scores);

  return (
    <tr>
      <td className="py-2 pr-4 text-zinc-800 [overflow-wrap:anywhere] dark:text-zinc-200">
        {result.text}
        <div className="mt-1.5 max-w-[12rem]">
          <DistributionBar scores={result.scores} thin />
        </div>
      </td>
      <td className={`py-2 pr-4 font-medium ${LABEL_STYLE[label].text}`}>
        {LABEL_STYLE[label].name}
      </td>
      <td className="py-2 pr-4 text-zinc-600 dark:text-zinc-300">
        {result.emotion ? (
          <span className="capitalize">{result.emotion.label}</span>
        ) : (
          <span className="text-zinc-500 dark:text-zinc-400">None clear</span>
        )}
      </td>
      {LABELS.map((score) => (
        <td
          key={score}
          className="py-2 pl-4 text-right tabular-nums text-zinc-600 dark:text-zinc-300"
        >
          {formatTenths(tenths[score])}
        </td>
      ))}
    </tr>
  );
}

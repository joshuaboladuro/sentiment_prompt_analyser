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
/** Short at first, so the charts under the table are close by. */
const FIRST_ROWS = 10;
const MORE_ROWS = 50;
/** On a phone each row puts the message on its own line, with the emotion and scores under it. */
const PHONE_ROW = "max-sm:grid max-sm:grid-cols-[1.4fr_1fr_1fr_1fr] max-sm:items-baseline";

interface Props {
  results: BatchResult[];
  /** How many messages have each label as their top score. */
  counts: Record<Label, number>;
}

export function BatchTable({ results, counts }: Props) {
  const [filter, setFilter] = useState<LabelFilter>("all");
  const [sortBy, setSortBy] = useState<Label | null>(null);
  const [limit, setLimit] = useState(FIRST_ROWS);

  const rows = rowOrder(results, filter, sortBy);
  const shown = rows.slice(0, limit);
  const showFiltered = (option: LabelFilter) => {
    setFilter(option);
    setLimit(FIRST_ROWS);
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
                ? "border-ink bg-ink text-page"
                : "border-line text-soft hover:border-muted"
            }`}
          >
            {option === "all" ? "All" : LABEL_STYLE[option].name}{" "}
            <span className={`tabular-nums ${filter === option ? "opacity-70" : "text-muted"}`}>
              {countOf(option)}
            </span>
          </button>
        ))}
      </div>

      {/* Focusable so the table can be scrolled sideways from the keyboard on a tablet. */}
      <div
        role="region"
        aria-label="Scores for each message"
        tabIndex={0}
        className="mt-4 overflow-x-auto"
      >
        <table className="w-full text-left sm:min-w-[42rem] text-sm">
          <thead className="text-xs text-muted">
            <tr className={PHONE_ROW}>
              <th className="pb-2 pr-4 font-medium max-sm:sr-only">Message</th>
              <th className="pb-2 pr-4 font-medium max-sm:hidden">Label</th>
              <th className="pb-2 pr-4 font-medium">Emotion</th>
              {LABELS.map((label) => (
                <th
                  key={label}
                  aria-sort={sortBy === label ? "descending" : "none"}
                  className="pb-2 text-right font-medium sm:pl-4"
                >
                  <button
                    type="button"
                    onClick={() => setSortBy(sortBy === label ? null : label)}
                    title={sortBy === label ? "Back to the order given" : `Most ${label} first`}
                    className="whitespace-nowrap hover:text-ink"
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
          <tbody className="divide-y divide-line">
            {shown.map((position) => (
              <ResultRow key={position} result={results[position]} />
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="py-4 text-sm text-muted">No message in this batch has that label.</p>
        )}
      </div>

      {rows.length > FIRST_ROWS && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p role="status" className="text-sm text-soft">
            Showing {shown.length} of {rows.length}
          </p>
          {shown.length < rows.length && (
            <>
              <button
                type="button"
                onClick={() => setLimit(limit + MORE_ROWS)}
                className={QUIET_BUTTON}
              >
                Show {Math.min(MORE_ROWS, rows.length - shown.length)} more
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
    <tr className={PHONE_ROW}>
      <td className="text-ink [overflow-wrap:anywhere] max-sm:col-span-full max-sm:pt-3 sm:py-2 sm:pr-4">
        {result.text}
        <div className="mt-1.5 sm:max-w-[12rem]">
          <DistributionBar scores={result.scores} thin />
        </div>
      </td>
      <td className={`py-2 pr-4 font-medium max-sm:hidden ${LABEL_STYLE[label].text}`}>
        {LABEL_STYLE[label].name}
      </td>
      <td className="py-2 text-soft max-sm:pb-3 max-sm:text-xs sm:pr-4">
        {result.emotion ? (
          <span className="capitalize">{result.emotion.label}</span>
        ) : (
          <span className="text-muted">None clear</span>
        )}
      </td>
      {LABELS.map((score) => (
        <td
          key={score}
          className={`py-2 text-right tabular-nums text-soft max-sm:pb-3 max-sm:text-xs sm:pl-4 ${
            score === label ? "max-sm:font-semibold max-sm:text-ink" : ""
          }`}
        >
          {formatTenths(tenths[score])}
        </td>
      ))}
    </tr>
  );
}

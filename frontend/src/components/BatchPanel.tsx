"use client";

import { useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  MAX_MESSAGES,
  analyseInChunks,
  describeLoad,
  messagesFromFile,
  messagesFromLines,
  resultsToCsv,
  type BatchModels,
  type BatchResult,
} from "@/analysis/batch";
import { MIN_THEME_SIZE, themeOfEachMessage, type Theme } from "@/analysis/themes";
import { buildTimeline } from "@/analysis/timeline";
import { BatchProgress } from "./BatchProgress";
import { BatchResults } from "./BatchResults";
import { BUTTON, QUIET_BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { EXAMPLE_REVIEWS, EXAMPLE_REVIEW_DAYS } from "./examples";
import { OverTime } from "./OverTime";
import { ThemePanel, type ThemePanelProps } from "./ThemePanel";

type Days = (string | null)[];

function csvOf(results: BatchResult[], days: Days | null, themes: Theme[] | null): string {
  const messages = results.map((result) => result.text);
  return resultsToCsv(results, {
    days,
    themes: themes && themeOfEachMessage(messages, themes),
  });
}

function download(filename: string, contents: string): void {
  const url = URL.createObjectURL(new Blob([contents], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

interface Props extends BatchModels, Pick<ThemePanelProps, "embed" | "groupByMeaning"> {}

export function BatchPanel({ classify, readEmotions, embed, groupByMeaning }: Props) {
  const [input, setInput] = useState("");
  const [results, setResults] = useState<BatchResult[] | null>(null);
  const [themes, setThemes] = useState<Theme[] | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileNote, setFileNote] = useState<string | null>(null);
  /** The day of each message in the box, while the box still holds exactly what came with them. */
  const [days, setDays] = useState<Days | null>(null);
  /** The days the results were scored with, which outlive later edits to the box. */
  const [resultDays, setResultDays] = useState<Days | null>(null);
  /** How many messages the last run was asked to score, when it was stopped before the end. */
  const [stoppedShortOf, setStoppedShortOf] = useState<number | null>(null);
  const stopper = useRef<AbortController | null>(null);

  const messages = messagesFromLines(input);
  const overLimit = messages.length > MAX_MESSAGES;
  const running = done !== null;
  const timeline = useMemo(
    () => (results && resultDays ? buildTimeline(results, resultDays) : null),
    [results, resultDays],
  );

  const replaceInput = (text: string, itsDays: Days | null = null) => {
    setInput(text);
    setFileNote(null);
    setDays(itsDays);
    setResults(null);
    setThemes(null);
    setResultDays(null);
    setStoppedShortOf(null);
  };

  const loadFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const loaded = await messagesFromFile(file);
    replaceInput(loaded.messages.join("\n"), loaded.dates?.days);
    setFileNote(describeLoad(file.name, loaded));
    event.target.value = "";
  };

  const run = async () => {
    setError(null);
    setDone(0);
    // Themes only describe the results they were found in.
    setThemes(null);
    setStoppedShortOf(null);
    stopper.current = new AbortController();
    try {
      const scored = await analyseInChunks(
        messages,
        { classify, readEmotions },
        setDone,
        stopper.current.signal,
      );
      setResults(scored);
      setResultDays(days?.length === messages.length ? days.slice(0, scored.length) : null);
      setStoppedShortOf(scored.length < messages.length ? messages.length : null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The batch could not be analysed.");
    } finally {
      setDone(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="flex flex-col gap-4">
        <textarea
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            setFileNote(null);
            setDays(null);
          }}
          placeholder={
            "Paste one message per line...\nLoved the new update\nStill waiting on a refund"
          }
          rows={7}
          readOnly={running}
          aria-label="Messages to analyse, one per line"
          className="w-full resize-y bg-transparent leading-relaxed text-zinc-900 placeholder:text-zinc-500 focus:outline-none dark:placeholder:text-zinc-400 dark:text-zinc-100"
        />
        <div className="flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <button
            type="button"
            onClick={run}
            disabled={messages.length === 0 || overLimit || running}
            className={BUTTON}
          >
            {running
              ? `Analysing ${done} of ${messages.length}`
              : `Analyse ${messages.length} ${messages.length === 1 ? "message" : "messages"}`}
          </button>
          <label className={`${QUIET_BUTTON} cursor-pointer`}>
            Upload a .csv or .txt file
            <input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={loadFile} hidden />
          </label>
          <button
            type="button"
            onClick={() => replaceInput(EXAMPLE_REVIEWS.join("\n"), EXAMPLE_REVIEW_DAYS)}
            className={QUIET_BUTTON}
          >
            Use made up examples
          </button>
          {results && (
            <button
              type="button"
              onClick={() => download("sentiment-results.csv", csvOf(results, resultDays, themes))}
              className={QUIET_BUTTON}
            >
              Download results as CSV
            </button>
          )}
        </div>
        {running && (
          <BatchProgress
            done={done}
            total={messages.length}
            onStop={() => stopper.current?.abort()}
          />
        )}
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {overLimit
            ? `That is ${messages.length} messages. The limit is ${MAX_MESSAGES} at a time.`
            : `Up to ${MAX_MESSAGES} messages at a time. A CSV file is read from its text, message, review or comment column, or its first column, and a date column adds a chart over time. Files are read in your browser and never uploaded.`}
        </p>
        {fileNote && (
          <p role="status" className="text-sm text-zinc-700 dark:text-zinc-300">
            {fileNote}
          </p>
        )}
        {results && stoppedShortOf && (
          <p role="status" className="text-sm text-zinc-700 dark:text-zinc-300">
            Stopped after {results.length} of {stoppedShortOf} messages. Everything below covers
            those {results.length}.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        )}
      </Card>

      {results && <BatchResults results={results} />}
      {timeline && <OverTime timeline={timeline} />}
      {results && results.length >= MIN_THEME_SIZE && (
        <ThemePanel
          results={results}
          themes={themes}
          onThemes={setThemes}
          embed={embed}
          groupByMeaning={groupByMeaning}
        />
      )}
    </div>
  );
}

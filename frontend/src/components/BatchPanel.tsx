"use client";

import { useState, type ChangeEvent } from "react";
import {
  MAX_MESSAGES,
  analyseInChunks,
  messagesFromFile,
  messagesFromLines,
  resultsToCsv,
  type BatchModels,
  type BatchResult,
} from "@/analysis/batch";
import { BatchResults } from "./BatchResults";
import { BUTTON, QUIET_BUTTON } from "./buttonStyle";
import { Card } from "./Card";

function download(filename: string, contents: string): void {
  const url = URL.createObjectURL(new Blob([contents], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function BatchPanel({ classify, readEmotions }: BatchModels) {
  const [input, setInput] = useState("");
  const [results, setResults] = useState<BatchResult[] | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const messages = messagesFromLines(input);
  const overLimit = messages.length > MAX_MESSAGES;
  const running = done !== null;

  const loadFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setInput((await messagesFromFile(file)).join("\n"));
    setResults(null);
    event.target.value = "";
  };

  const run = async () => {
    setError(null);
    setDone(0);
    try {
      setResults(await analyseInChunks(messages, { classify, readEmotions }, setDone));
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
          onChange={(event) => setInput(event.target.value)}
          placeholder={
            "Paste one message per line...\nLoved the new update\nStill waiting on a refund"
          }
          rows={7}
          aria-label="Messages to analyse, one per line"
          className="w-full resize-y bg-transparent leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100"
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
          {results && (
            <button
              type="button"
              onClick={() => download("sentiment-results.csv", resultsToCsv(results))}
              className={QUIET_BUTTON}
            >
              Download results as CSV
            </button>
          )}
        </div>
        <p className="text-xs text-zinc-400">
          {overLimit
            ? `That is ${messages.length} messages. The limit is ${MAX_MESSAGES} at a time.`
            : `Up to ${MAX_MESSAGES} messages at a time. For a CSV file the first column is used. Files are read in your browser and never uploaded.`}
        </p>
        {error && (
          <p role="alert" className="text-sm text-negative">
            {error}
          </p>
        )}
      </Card>

      {results && <BatchResults results={results} />}
    </div>
  );
}

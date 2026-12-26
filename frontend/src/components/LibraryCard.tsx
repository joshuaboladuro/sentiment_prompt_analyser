"use client";

import { useState, type ChangeEvent } from "react";
import { messagesFromFile } from "@/analysis/loadFile";
import { MAX_PASSAGES, type Library } from "@/library/useLibrary";
import { BUTTON, QUIET_BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { EXAMPLE_REVIEWS } from "./examples";

const EXAMPLE_NAME = "Made up shop reviews";

/** A name for pasted text, taken from how it starts. */
export function nameFor(text: string): string {
  const [firstLine] = text.trim().split("\n");
  return firstLine.length > 40 ? `${firstLine.slice(0, 40).trimEnd()}...` : firstLine;
}

export function LibraryCard({ library }: { library: Library }) {
  const { phase, saved, sources, total, progress, add, change, retry } = library;
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const busy = phase !== "ready" || progress !== null;

  const store = async (name: string, text: string) => {
    setError(null);
    try {
      await add(name, text);
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The text could not be added.");
      return false;
    }
  };

  const addInput = async () => {
    if (await store(nameFor(input), input)) setInput("");
  };

  const addFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = "";
    await store(file.name, (await messagesFromFile(file)).messages.join("\n"));
  };

  return (
    <Card aria-label="Your library" className="flex flex-col gap-4">
      <textarea
        value={input}
        onChange={(event) => setInput(event.target.value)}
        placeholder="Paste reviews, notes or a document..."
        rows={5}
        aria-label="Text to add to your library"
        className="w-full resize-y bg-transparent leading-relaxed text-zinc-900 placeholder:text-zinc-500 focus:outline-none dark:placeholder:text-zinc-400 dark:text-zinc-100"
      />
      <div className="flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
        <button
          type="button"
          onClick={addInput}
          disabled={busy || !input.trim()}
          className={BUTTON}
        >
          {progress ? `Reading ${progress.done} of ${progress.total}` : "Add to library"}
        </button>
        <button
          type="button"
          onClick={() => store(EXAMPLE_NAME, EXAMPLE_REVIEWS.join("\n"))}
          disabled={busy}
          className={QUIET_BUTTON}
        >
          Use made up reviews
        </button>
        <label
          className={`${QUIET_BUTTON} ${busy ? "cursor-not-allowed opacity-40" : "cursor-pointer"}`}
        >
          Upload .txt, .md or .csv
          <input
            type="file"
            accept=".txt,.md,.csv,text/plain,text/markdown,text/csv"
            onChange={addFile}
            disabled={busy}
            hidden
          />
        </label>
      </div>

      {phase === "opening" && (
        <p role="status" className="text-sm text-zinc-500 dark:text-zinc-400">
          Opening a vector database in your browser. The first time downloads a few megabytes.
        </p>
      )}
      {phase === "failed" && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
          <span className="text-red-700 dark:text-red-400">The database did not open.</span>
          <button type="button" onClick={retry} className={QUIET_BUTTON}>
            Try again
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}

      {sources.length > 0 && (
        <ul
          aria-label="In your library"
          className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800"
        >
          {sources.map(({ name, passages }) => (
            <li key={name} className="flex items-center gap-3 py-2">
              <span className="min-w-0 flex-1 truncate text-zinc-800 dark:text-zinc-100">
                {name}
              </span>
              <span className="tabular-nums text-zinc-500 dark:text-zinc-400">
                {passages} {passages === 1 ? "passage" : "passages"}
              </span>
              <button
                type="button"
                onClick={() => change((current) => current.removeSource(name))}
                aria-label={`Remove ${name}`}
                className="rounded px-2 py-1 text-zinc-600 underline hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-50"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        {total} of {MAX_PASSAGES} passages, each stored with a vector of its meaning in Postgres
        with pgvector, running inside your browser.{" "}
        {saved
          ? "It is still here when you come back."
          : "This tab cannot save it, so it goes when you close the tab."}
      </p>
    </Card>
  );
}

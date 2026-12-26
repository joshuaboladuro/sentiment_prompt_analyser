"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { messagesFromFile } from "@/analysis/loadFile";
import { MAX_PASSAGES, type Library } from "@/library/useLibrary";
import { BUTTON, ICON_BUTTON, QUIET_BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { EXAMPLE_REVIEWS } from "./examples";
import { ExamplesButton } from "./ExamplesButton";
import { Section } from "./Section";
import { UploadButton } from "./UploadButton";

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

  const store = async (name: string, text: string | Promise<string>) => {
    setError(null);
    try {
      await add(name, await text);
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The text could not be added.");
      return false;
    }
  };

  const addInput = async () => {
    if (await store(nameFor(input), input)) setInput("");
  };

  const addFile = (file: File) =>
    store(
      file.name,
      messagesFromFile(file).then(({ messages }) => messages.join("\n")),
    );

  return (
    <Card aria-label="Your library">
      <Section
        title="Your text"
        info={
          <>
            {total} of {MAX_PASSAGES} passages, each stored with a vector of its meaning in Postgres
            with pgvector, running inside your browser.{" "}
            {saved
              ? "It is still here when you come back."
              : "This tab cannot save it, so it goes when you close the tab."}
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Paste reviews, notes or a document..."
            rows={4}
            aria-label="Text to add to your library"
            className="w-full resize-y bg-transparent leading-relaxed text-ink placeholder:text-muted focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
            <button
              type="button"
              onClick={addInput}
              disabled={busy || !input.trim()}
              className={BUTTON}
            >
              {progress ? `Reading ${progress.done} of ${progress.total}` : "Add to library"}
            </button>
            <ExamplesButton
              onClick={() => store(EXAMPLE_NAME, EXAMPLE_REVIEWS.join("\n"))}
              disabled={busy}
            />
            <UploadButton
              files=".txt, .md or .csv"
              accept=".txt,.md,.csv,text/plain,text/markdown,text/csv"
              disabled={busy}
              onFile={addFile}
            />
          </div>

          {phase === "opening" && (
            <p role="status" className="text-sm text-muted">
              Opening a small database in your browser...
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
            <ul aria-label="In your library" className="divide-y divide-line text-sm">
              {sources.map(({ name, passages }) => (
                <li key={name} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1 truncate text-ink">{name}</span>
                  <span className="tabular-nums text-muted">
                    {passages} {passages === 1 ? "passage" : "passages"}
                  </span>
                  <button
                    type="button"
                    onClick={() => change((current) => current.removeSource(name))}
                    aria-label={`Remove ${name}`}
                    title={`Remove ${name}`}
                    className={ICON_BUTTON}
                  >
                    <X size={16} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Section>
    </Card>
  );
}

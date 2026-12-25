"use client";

import { useState, type ChangeEvent } from "react";
import { MAX_MESSAGES, messagesFromFile, messagesFromLines } from "@/analysis/batch";
import { buildIndex, type SearchHit, type SearchIndex } from "@/analysis/search";
import { useSearch } from "@/analysis/useSearch";
import { BUTTON, QUIET_BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { EXAMPLE_MESSAGES } from "./examples";

const HITS_SHOWN = 5;

type Embed = (texts: string[]) => Promise<number[][]>;

interface Props {
  embed: Embed;
  /** Held by the app rather than here, so the Ask AI tab can search the same messages. */
  index: SearchIndex | null;
  onIndex: (index: SearchIndex | null) => void;
}

export function SearchPanel({ embed, index, onIndex }: Props) {
  const [input, setInput] = useState("");
  const [done, setDone] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const hits = useSearch(query, index, embed, HITS_SHOWN);

  const messages = messagesFromLines(input);
  const overLimit = messages.length > MAX_MESSAGES;
  const running = done !== null;

  // An index only matches the messages it was built from, so any edit throws it away.
  const replaceInput = (text: string) => {
    setInput(text);
    onIndex(null);
  };

  const loadFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    replaceInput((await messagesFromFile(file)).join("\n"));
    event.target.value = "";
  };

  const run = async () => {
    setError(null);
    setDone(0);
    try {
      onIndex(await buildIndex(messages, embed, setDone));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The messages could not be read.");
    } finally {
      setDone(null);
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
      <Card className="flex flex-col gap-4">
        <textarea
          value={input}
          onChange={(event) => replaceInput(event.target.value)}
          placeholder="Paste one message per line, then search them by meaning..."
          rows={9}
          aria-label="Messages to search, one per line"
          className="w-full resize-y bg-transparent leading-relaxed text-zinc-900 placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100"
        />
        <div className="flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <button
            type="button"
            onClick={run}
            disabled={messages.length === 0 || overLimit || running || index !== null}
            className={BUTTON}
          >
            {running
              ? `Reading ${done} of ${messages.length}`
              : readButtonName(messages.length, index)}
          </button>
          <label className={`${QUIET_BUTTON} cursor-pointer`}>
            Upload a .csv or .txt file
            <input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={loadFile} hidden />
          </label>
          <button
            type="button"
            onClick={() => replaceInput(EXAMPLE_MESSAGES.join("\n"))}
            className={QUIET_BUTTON}
          >
            Use made up examples
          </button>
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {overLimit
            ? `That is ${messages.length} messages. The limit is ${MAX_MESSAGES} at a time.`
            : `Up to ${MAX_MESSAGES} messages. Each one is turned into a vector in your browser, so nothing is uploaded.`}
        </p>
        {error && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        )}
      </Card>

      <Card aria-label="Search" className="flex flex-col gap-4">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          disabled={!index}
          placeholder={index ? "Describe what you are looking for..." : "Read the messages first"}
          aria-label="Search by meaning"
          className="w-full rounded-lg border border-zinc-200 bg-transparent px-3 py-2 text-zinc-900 placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-100"
        />
        {hits ? (
          <HitList hits={hits} />
        ) : (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Search finds messages that mean the same thing, even when they share no words. Try
            &quot;late delivery&quot; or &quot;billing problem&quot;.
          </p>
        )}
      </Card>
    </div>
  );
}

function readButtonName(count: number, index: SearchIndex | null): string {
  const noun = count === 1 ? "message" : "messages";
  return index ? `${count} ${noun} ready to search` : `Read ${count} ${noun}`;
}

function HitList({ hits }: { hits: SearchHit[] }) {
  return (
    <div>
      <ol className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {hits.map((hit, position) => (
          <li key={position} className="flex items-baseline justify-between gap-4 py-2 text-sm">
            <span className="text-zinc-800 dark:text-zinc-200">{hit.text}</span>
            <span className="shrink-0 font-semibold tabular-nums text-indigo-600 dark:text-indigo-300">
              {hit.similarity.toFixed(3)}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
        The number is cosine similarity between sentence embeddings. 1.000 means the same meaning
        and values near 0 mean unrelated.
      </p>
    </div>
  );
}

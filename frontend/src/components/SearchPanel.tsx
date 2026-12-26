"use client";

import { useMemo, useState, type ChangeEvent } from "react";
import { MAX_MESSAGES } from "@/analysis/batch";
import { describeLoad, messagesFromFile, messagesFromLines } from "@/analysis/loadFile";
import { atLeast, buildIndex, DEFAULT_MINIMUM, type SearchIndex } from "@/analysis/search";
import type { Scores } from "@/analysis/types";
import { useScoresFor } from "@/analysis/useScoresFor";
import { useSearch } from "@/analysis/useSearch";
import { BUTTON, QUIET_BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { EXAMPLE_MESSAGES, EXAMPLE_QUERIES } from "./examples";
import { SearchHits } from "./SearchHits";
import { SearchMatches } from "./SearchMatches";

const HITS_PER_PAGE = 5;

interface Props {
  embed: (texts: string[]) => Promise<number[][]>;
  classify: (texts: string[]) => Promise<Scores[]>;
  /** The box and its index are held by the app, so the Chat tab can fill and search them too. */
  input: string;
  onInput: (input: string) => void;
  index: SearchIndex | null;
  onIndex: (index: SearchIndex | null) => void;
}

export function SearchPanel({ embed, classify, input, onInput, index, onIndex }: Props) {
  const [done, setDone] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fileNote, setFileNote] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(HITS_PER_PAGE);
  const [minimum, setMinimum] = useState(DEFAULT_MINIMUM);
  const ranked = useSearch(query, index, embed);
  const hits = useMemo(() => ranked?.slice(0, shown) ?? null, [ranked, shown]);
  const matches = useMemo(() => atLeast(ranked ?? [], minimum), [ranked, minimum]);
  const textsToScore = useMemo(
    () => [...(hits ?? []), ...matches].map((hit) => hit.text),
    [hits, matches],
  );
  const scores = useScoresFor(textsToScore, classify);

  const messages = messagesFromLines(input);
  const overLimit = messages.length > MAX_MESSAGES;
  const running = done !== null;

  // An index only matches the messages it was built from, so any edit throws it away.
  const replaceInput = (text: string) => {
    onInput(text);
    setFileNote(null);
    onIndex(null);
    setShown(HITS_PER_PAGE);
  };

  const loadFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const loaded = await messagesFromFile(file);
    replaceInput(loaded.messages.join("\n"));
    // Search only uses the messages, so the note leaves out what came beside them.
    setFileNote(describeLoad(file.name, { ...loaded, dates: null, groups: [] }));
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
          className="w-full resize-y max-sm:h-28 bg-transparent leading-relaxed text-zinc-900 placeholder:text-zinc-500 focus:outline-none dark:placeholder:text-zinc-400 dark:text-zinc-100"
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
          <button
            type="button"
            onClick={() => replaceInput(EXAMPLE_MESSAGES.join("\n"))}
            className={QUIET_BUTTON}
          >
            Use made up examples
          </button>
          <label className={`${QUIET_BUTTON} cursor-pointer`}>
            Upload a .csv or .txt file
            <input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={loadFile} hidden />
          </label>
        </div>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {overLimit
            ? `That is ${messages.length} messages. The limit is ${MAX_MESSAGES} at a time.`
            : `Up to ${MAX_MESSAGES} messages. Each one is turned into a vector in your browser, so nothing is uploaded.`}
        </p>
        {fileNote && (
          <p role="status" className="text-sm text-zinc-700 dark:text-zinc-300">
            {fileNote}
          </p>
        )}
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
          className="w-full rounded-lg border border-zinc-200 bg-transparent px-3 py-2 text-zinc-900 placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:border-zinc-400 disabled:cursor-not-allowed disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-100"
        />
        {hits && index ? (
          <>
            <SearchMatches
              matches={matches}
              total={index.messages.length}
              minimum={minimum}
              onMinimum={setMinimum}
              scores={scores}
            />
            <SearchHits hits={hits} total={index.messages.length} scores={scores} />
            {hits.length === shown && shown < index.messages.length && (
              <button
                type="button"
                onClick={() => setShown(shown + HITS_PER_PAGE)}
                className={`${QUIET_BUTTON} self-start`}
              >
                Show {Math.min(HITS_PER_PAGE, index.messages.length - shown)} more
              </button>
            )}
          </>
        ) : (
          <>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Search finds messages that mean the same thing, even when they share no words.
              {index && " Try one of these:"}
            </p>
            {index && (
              <ul className="flex flex-wrap gap-2">
                {EXAMPLE_QUERIES.map((example) => (
                  <li key={example}>
                    <button
                      type="button"
                      onClick={() => setQuery(example)}
                      className={QUIET_BUTTON}
                    >
                      {example}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Card>
    </div>
  );
}

function readButtonName(count: number, index: SearchIndex | null): string {
  const noun = count === 1 ? "message" : "messages";
  return index ? `${count} ${noun} ready to search` : `Read ${count} ${noun}`;
}

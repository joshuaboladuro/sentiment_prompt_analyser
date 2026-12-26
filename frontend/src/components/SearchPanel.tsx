"use client";

import { Check } from "lucide-react";
import { useMemo, useState } from "react";
import { MAX_MESSAGES } from "@/analysis/batch";
import { besideMessages, NOTHING_BESIDE, type Beside } from "@/analysis/beside";
import { describeLoad, messagesFromFile, messagesFromLines } from "@/analysis/loadFile";
import { atLeast, buildIndex, DEFAULT_MINIMUM, type SearchIndex } from "@/analysis/search";
import type { Scores } from "@/analysis/types";
import { useScoresFor } from "@/analysis/useScoresFor";
import { useSearch } from "@/analysis/useSearch";
import { BUTTON, QUIET_BUTTON } from "./buttonStyle";
import { Card } from "./Card";
import { ExampleChips } from "./ExampleChips";
import { EXAMPLE_MESSAGES, EXAMPLE_SEARCHES } from "./examples";
import { ExamplesButton } from "./ExamplesButton";
import { SearchHits } from "./SearchHits";
import { SearchMatches } from "./SearchMatches";
import { UploadButton } from "./UploadButton";

const HITS_PER_PAGE = 5;

interface Props {
  embed: (texts: string[]) => Promise<number[][]>;
  classify: (texts: string[]) => Promise<Scores[]>;
  /** The box and its index are held by the app, so the Chat tab can fill and search them too. */
  input: string;
  /** The dates and groups from an uploaded file, which only the chat's counting needs. */
  beside: Beside;
  onInput: (input: string, beside: Beside) => void;
  index: SearchIndex | null;
  onIndex: (index: SearchIndex | null) => void;
}

export function SearchPanel({ embed, classify, input, beside, onInput, index, onIndex }: Props) {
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
  const replaceInput = (text: string, itsBeside = NOTHING_BESIDE) => {
    onInput(text, itsBeside);
    setFileNote(null);
    onIndex(null);
    setShown(HITS_PER_PAGE);
  };

  const loadFile = async (file: File) => {
    setError(null);
    try {
      const loaded = await messagesFromFile(file);
      replaceInput(loaded.messages.join("\n"), besideMessages(loaded));
      // Search only uses the messages, so the note leaves out what came beside them.
      setFileNote(describeLoad(file.name, { ...loaded, dates: null, groups: [] }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The file could not be read.");
    }
  };

  const run = async (texts: string[], itsBeside: Beside) => {
    setError(null);
    setDone(0);
    try {
      onIndex({ ...(await buildIndex(texts, embed, setDone)), beside: itsBeside });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The messages could not be read.");
    } finally {
      setDone(null);
    }
  };

  const runExamples = () => {
    replaceInput(EXAMPLE_MESSAGES.join("\n"));
    setQuery(EXAMPLE_SEARCHES[0].text);
    run(EXAMPLE_MESSAGES, NOTHING_BESIDE);
  };

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      <Card className="flex flex-col gap-4">
        <textarea
          value={input}
          onChange={(event) => replaceInput(event.target.value)}
          placeholder="Paste one message per line, then search them by meaning..."
          rows={9}
          readOnly={running}
          aria-label="Messages to search, one per line"
          className="w-full resize-y max-sm:h-28 bg-transparent leading-relaxed text-ink placeholder:text-muted focus:outline-none"
        />
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
          {index ? (
            <p role="status" className="flex items-center gap-1.5 py-2 pr-2 text-sm text-soft">
              <Check size={16} aria-hidden className="text-emerald-700 dark:text-emerald-400" />
              {countOf(messages.length)} ready
            </p>
          ) : (
            <button
              type="button"
              onClick={() => run(messages, beside)}
              disabled={messages.length === 0 || overLimit || running}
              className={BUTTON}
            >
              {running
                ? `Reading ${done} of ${messages.length}`
                : `Read ${countOf(messages.length)}`}
            </button>
          )}
          <ExamplesButton disabled={running} onClick={runExamples} />
          <UploadButton
            files="a .csv or .txt file"
            accept=".csv,.txt,text/csv,text/plain"
            disabled={running}
            onFile={loadFile}
          />
        </div>
        <p className="text-xs text-muted">
          {overLimit
            ? `That is ${messages.length} messages. The limit is ${MAX_MESSAGES} at a time.`
            : `Up to ${MAX_MESSAGES}, one per line. Read in your browser, never uploaded.`}
        </p>
        {fileNote && (
          <p role="status" className="text-sm text-soft">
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
          className="w-full rounded-lg border border-line bg-transparent px-3.5 py-2.5 text-ink placeholder:text-muted focus:border-accent disabled:cursor-not-allowed disabled:opacity-60"
        />
        {index && (
          <ExampleChips examples={EXAMPLE_SEARCHES} label="Searches to try" onPick={setQuery} />
        )}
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
          <p className="text-sm text-muted">
            Finds messages that mean the same thing, even with no words in common.
          </p>
        )}
      </Card>
    </div>
  );
}

function countOf(messages: number): string {
  return `${messages} ${messages === 1 ? "message" : "messages"}`;
}
